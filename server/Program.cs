using Microsoft.EntityFrameworkCore;
using server.Data;
using System.Text.Json.Serialization;
using server.Services;
using server.Middleware;

var builder = WebApplication.CreateBuilder(args);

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
builder.Services.AddSwaggerGen();

// Application services
builder.Services.AddScoped<TransactionService>();
builder.Services.AddScoped<EquipmentUnitService>();
builder.Services.AddScoped<RentalAvailabilityService>();
builder.Services.AddScoped<RentalEligibilityService>();
builder.Services.AddScoped<RentalPricingService>();
builder.Services.AddScoped<RentalService>();

// Business date and time services
builder.Services.AddSingleton<TimeProvider>(TimeProvider.System);
builder.Services.AddSingleton<BusinessDateProvider>();

var app = builder.Build();



app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

app.UseCors("AllowReact");

app.UseMiddleware<TransactionConflictMiddleware>();

app.MapControllers();

app.Run();