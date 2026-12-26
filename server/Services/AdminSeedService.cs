using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using server.Data;
using server.Enums;
using server.Models;
using server.Settings;

namespace server.Services;

public class AdminSeedService
{
    private readonly AppDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly AdminSeedSettings _settings;
    private readonly TimeProvider _timeProvider;
    private readonly ILogger<AdminSeedService> _logger;

    public AdminSeedService(
        AppDbContext context,
        IPasswordHasher<User> passwordHasher,
        IOptions<AdminSeedSettings> settings,
        TimeProvider timeProvider,
        ILogger<AdminSeedService> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _settings = settings.Value;
        _timeProvider = timeProvider;
        _logger = logger;
    }

    public async Task SeedAsync(
        CancellationToken cancellationToken = default)
    {
        // Never overwrite or recreate existing accounts
        if (await _context.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        // Validate initial administrator configuration
        ValidateSettings();

        var now = _timeProvider.GetUtcNow().UtcDateTime;

        var user = new User
        {
            Username = _settings.Username.Trim(),

            NormalizedUsername =
                AuthService.NormalizeUsername(_settings.Username),

            FirstName = _settings.FirstName.Trim(),
            LastName = _settings.LastName.Trim(),

            Role = UserRole.Admin,
            IsActive = true,

            CreatedAt = now,
            UpdatedAt = now,
            LastLoginAt = null
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            _settings.Password);

        _context.Users.Add(user);

        await _context.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Initial administrator account created successfully.");
    }

    private void ValidateSettings()
    {
        var username = _settings.Username.Trim();
        var firstName = _settings.FirstName.Trim();
        var lastName = _settings.LastName.Trim();
        var password = _settings.Password;

        if (string.IsNullOrWhiteSpace(username) ||
            username.Length > 50 ||
            AuthService.NormalizeUsername(username).Length > 50)
        {
            throw new InvalidOperationException(
                "Initial administrator username is invalid.");
        }

        if (string.IsNullOrWhiteSpace(firstName) ||
            firstName.Length > 100)
        {
            throw new InvalidOperationException(
                "Initial administrator first name is invalid.");
        }

        if (string.IsNullOrWhiteSpace(lastName) ||
            lastName.Length > 100)
        {
            throw new InvalidOperationException(
                "Initial administrator last name is invalid.");
        }

        var passwordError = PasswordValidator.Validate(password);

        if (passwordError != null)
        {
            throw new InvalidOperationException(
                $"Initial administrator password is invalid: {passwordError}");
        }
    }
}