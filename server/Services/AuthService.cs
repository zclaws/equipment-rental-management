using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using server.Data;
using server.DTOs.Auth;
using server.Models;
using server.Settings;

namespace server.Services;

public class AuthService
{
    private readonly AppDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly JwtSettings _jwtSettings;
    private readonly TimeProvider _timeProvider;
    private readonly LoginTimingProtection _loginTimingProtection;
    public AuthService(
        AppDbContext context,
        IPasswordHasher<User> passwordHasher,
        IOptions<JwtSettings> jwtSettings,
        TimeProvider timeProvider,
        LoginTimingProtection loginTimingProtection)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtSettings = jwtSettings.Value;
        _timeProvider = timeProvider;
        _loginTimingProtection = loginTimingProtection;
    }

    // =========================
    // Login
    // =========================

    public async Task<LoginResponse?> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        var normalizedUsername =
            NormalizeUsername(request.Username);

        var user = await _context.Users
            .SingleOrDefaultAsync(
                u => u.NormalizedUsername == normalizedUsername,
                cancellationToken);

        if (user == null || !user.IsActive)
        {
            _loginTimingProtection.VerifyDummyPassword(
                _passwordHasher,
                request.Password);

            return null;
        }

        var verificationResult =
            _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                request.Password);

        if (verificationResult ==
            PasswordVerificationResult.Failed)
        {
            return null;
        }

        var now = _timeProvider.GetUtcNow().UtcDateTime;

        // Upgrade older password hashes when necessary
        if (verificationResult ==
            PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                request.Password);

            user.UpdatedAt = now;
        }

        user.LastLoginAt = now;

        var expiresAt = now.AddMinutes(
            _jwtSettings.ExpirationMinutes);

        var accessToken = GenerateAccessToken(
            user,
            now,
            expiresAt);

        await _context.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return new LoginResponse
        {
            AccessToken = accessToken,
            TokenType = "Bearer",
            ExpiresAt = expiresAt,
            User = MapUser(user)
        };
    }

    // =========================
    // Current user
    // =========================

    public async Task<UserResponse?> GetCurrentUserAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var user = await _context.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(
                u => u.Id == userId && u.IsActive,
                cancellationToken);

        return user == null ? null : MapUser(user);
    }

    // =========================
    // Change password
    // =========================

    public async Task<bool> ChangePasswordAsync(
        int userId,
        int authVersion,
        ChangePasswordRequest request,
        CancellationToken cancellationToken = default)
    {
        // Validate the new password
        var passwordError =
            PasswordValidator.Validate(request.NewPassword);

        if (passwordError != null)
        {
            throw new ArgumentException(passwordError);
        }

        // Protect against concurrent account changes
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        // Retrieve the authenticated user
        var user = await _context.Users
            .SingleOrDefaultAsync(
                u => u.Id == userId,
                cancellationToken);

        if (user == null ||
            !user.IsActive ||
            user.AuthVersion != authVersion)
        {
            return false;
        }

        // Verify the current password
        var verificationResult =
            _passwordHasher.VerifyHashedPassword(
                user,
                user.PasswordHash,
                request.CurrentPassword);

        if (verificationResult ==
            PasswordVerificationResult.Failed)
        {
            throw new ArgumentException(
                "Current password is incorrect.");
        }

        // Prevent reusing the current password
        if (request.CurrentPassword == request.NewPassword)
        {
            throw new ArgumentException(
                "New password must be different from the current password.");
        }

        // Hash and store the new password
        user.PasswordHash =
            _passwordHasher.HashPassword(
                user,
                request.NewPassword);

        // Invalidate all existing sessions
        user.AuthVersion++;

        user.UpdatedAt =
            _timeProvider.GetUtcNow().UtcDateTime;

        await _context.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return true;
    }

    // =========================
    // JWT generation
    // =========================

    private string GenerateAccessToken(
        User user,
        DateTime issuedAt,
        DateTime expiresAt)
    {
        var claims = new[]
        {
            new Claim(
                JwtRegisteredClaimNames.Sub,
                user.Id.ToString()),

            new Claim(
                ClaimTypes.Name,
                user.Username),

            new Claim(
                ClaimTypes.Role,
                user.Role.ToString()),

            new Claim(
                "auth_version",
                user.AuthVersion.ToString()),

            new Claim(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(
            Convert.FromBase64String(_jwtSettings.Key));

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            notBefore: issuedAt,
            expires: expiresAt,
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler()
            .WriteToken(token);
    }

    // =========================
    // Helpers
    // =========================

    public static string NormalizeUsername(string username)
    {
        return username.Trim().ToUpperInvariant();
    }

    public static UserResponse MapUser(User user)
    {
        return new UserResponse
        {
            Id = user.Id,
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            FullName = $"{user.FirstName} {user.LastName}".Trim(),
            Role = user.Role,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt,
            LastLoginAt = user.LastLoginAt
        };
    }
}