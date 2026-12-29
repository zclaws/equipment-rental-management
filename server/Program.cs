using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi;
using System.Threading.RateLimiting;
using System.Security.Claims;
using server.Enums;
using server.Models;
using server.Settings;
using server.Data;
using System.Text.Json.Serialization;
using server.Services;
using server.Middleware;

var seedDemo = args.Contains(
    "--seed-demo",
    StringComparer.Ordinal);

var refreshDemo = args.Contains(
    "--refresh-demo",
    StringComparer.Ordinal);

if (seedDemo && refreshDemo)
{
    throw new InvalidOperationException(
        "Specify either --seed-demo or --refresh-demo, not both.");
}

var applicationArgs = args
    .Where(arg =>
        arg != "--seed-demo" &&
        arg != "--refresh-demo")
    .ToArray();

var builder = WebApplication.CreateBuilder(applicationArgs);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReact", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(
            new JsonStringEnumConverter(
                allowIntegerValues: false
            )
        );
    });

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    ));

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter your JWT access token."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference(
                "Bearer",
                document
            )] = new List<string>()
        });
});

// JWT settings
var jwtSettings = builder.Configuration
    .GetSection(JwtSettings.SectionName)
    .Get<JwtSettings>()
    ?? throw new InvalidOperationException(
        "JWT configuration is missing."
    );

if (string.IsNullOrWhiteSpace(jwtSettings.Key) ||
    string.IsNullOrWhiteSpace(jwtSettings.Issuer) ||
    string.IsNullOrWhiteSpace(jwtSettings.Audience) ||
    jwtSettings.ExpirationMinutes <= 0)
{
    throw new InvalidOperationException(
        "JWT configuration is invalid."
    );
}

var jwtKeyBytes = Convert.FromBase64String(jwtSettings.Key);

if (jwtKeyBytes.Length < 32)
{
    throw new InvalidOperationException(
        "JWT signing key must be at least 256 bits."
    );
}

builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection(JwtSettings.SectionName)
);

// Initial administrator settings
builder.Services.Configure<AdminSeedSettings>(
    builder.Configuration.GetSection(
        AdminSeedSettings.SectionName
    )
);

// Authentication
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = jwtSettings.Issuer,

                ValidateAudience = true,
                ValidAudience = jwtSettings.Audience,

                ValidateLifetime = true,
                RequireExpirationTime = true,

                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(
                    jwtKeyBytes
                ),

                ValidAlgorithms = new[]
                {
                    SecurityAlgorithms.HmacSha256
                },

                ClockSkew = TimeSpan.Zero
            };

        // Validate the current account on every authenticated request
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userIdClaim = context.Principal?
                    .FindFirstValue(ClaimTypes.NameIdentifier);

                var roleClaim = context.Principal?
                    .FindFirstValue(ClaimTypes.Role);

                var authVersionClaim = context.Principal?
                    .FindFirstValue("auth_version");

                // Validate user ID
                if (!int.TryParse(userIdClaim, out var userId) ||
                    userId <= 0)
                {
                    context.Fail("Invalid user identifier.");
                    return;
                }

                // Validate authentication version
                if (!int.TryParse(
                        authVersionClaim, out var authVersion) ||
                    authVersion <= 0)
                {
                    context.Fail("Invalid authentication version.");
                    return;
                }

                var dbContext = context.HttpContext.RequestServices
                    .GetRequiredService<AppDbContext>();

                var user = await dbContext.Users
                    .AsNoTracking()
                    .Where(u => u.Id == userId)
                    .Select(u => new
                    {
                        u.IsActive,
                        u.Role,
                        u.AuthVersion
                    })
                    .SingleOrDefaultAsync(
                        context.HttpContext.RequestAborted);

                // Check account availability
                if (user == null || !user.IsActive)
                {
                    context.Fail("Account is no longer available.");
                    return;
                }

                // Check account permissions
                if (roleClaim != user.Role.ToString())
                {
                    context.Fail("Account permissions have changed.");
                    return;
                }

                // Check whether the token has been invalidated
                if (authVersion != user.AuthVersion)
                {
                    context.Fail("Your session is no longer valid.");
                    return;
                }
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    // Require authentication by default
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();

    // Restrict administrator-only operations
    options.AddPolicy("AdminOnly", policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.RequireRole(UserRole.Admin.ToString());
    });
});
// Login rate limiting
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    options.AddPolicy("LoginPolicy", httpContext =>
    {
        var ipAddress =
            httpContext.Connection.RemoteIpAddress?.ToString()
            ?? "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ipAddress,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });

    options.OnRejected = async (context, cancellationToken) =>
    {
        if (context.Lease.TryGetMetadata(
            MetadataName.RetryAfter,
            out var retryAfter))
        {
            context.HttpContext.Response.Headers["Retry-After"] =
                Math.Ceiling(retryAfter.TotalSeconds).ToString();
        }

        await context.HttpContext.Response.WriteAsJsonAsync(
            new
            {
                message = "Too many login attempts. Please try again later."
            },
            cancellationToken);
    };
});

// Password hashing
builder.Services.AddScoped<
    IPasswordHasher<User>,
    PasswordHasher<User>
>();

// Application services
builder.Services.AddScoped<TransactionService>();
builder.Services.AddScoped<EquipmentUnitService>();
builder.Services.AddScoped<RentalAvailabilityService>();
builder.Services.AddScoped<RentalEligibilityService>();
builder.Services.AddScoped<RentalPricingService>();
builder.Services.AddScoped<RentalService>();
builder.Services.AddScoped<DashboardService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<StaffService>();
builder.Services.AddSingleton<LoginTimingProtection>();
builder.Services.AddScoped<AdminSeedService>();
builder.Services.AddScoped<DemoSeedService>();

// Business date and time services
builder.Services.AddSingleton<TimeProvider>(TimeProvider.System);
builder.Services.AddSingleton<BusinessDateProvider>();

var app = builder.Build();

if (seedDemo || refreshDemo)
{
    if (!app.Environment.IsDevelopment())
    {
        throw new InvalidOperationException(
            "Demo data operations are only permitted in Development.");
    }

    await using var scope =
        app.Services.CreateAsyncScope();

    var context = scope.ServiceProvider
        .GetRequiredService<AppDbContext>();

    var databaseName =
        context.Database.GetDbConnection().Database;

    if (!string.Equals(
            databaseName,
            "equipment_rental_demo",
            StringComparison.Ordinal))
    {
        throw new InvalidOperationException(
            "Demo data operations require the equipment_rental_demo database.");
    }

    var demoSeedService = scope.ServiceProvider
        .GetRequiredService<DemoSeedService>();

    if (seedDemo)
    {
        var adminSeedService = scope.ServiceProvider
            .GetRequiredService<AdminSeedService>();

        await adminSeedService.SeedAsync();

        await demoSeedService.SeedAsync();
    }
    else
    {
        await demoSeedService.RefreshAsync();
    }

    return;
}

// Normal application startup
await using (var scope = app.Services.CreateAsyncScope())
{
    var adminSeedService = scope.ServiceProvider
        .GetRequiredService<AdminSeedService>();

    await adminSeedService.SeedAsync();
}

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

app.UseCors("AllowReact");

app.UseMiddleware<TransactionConflictMiddleware>();

app.UseAuthentication();
app.UseAuthorization();

app.UseRateLimiter();

app.MapControllers();

app.Run();