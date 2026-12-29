using Microsoft.EntityFrameworkCore;
using server.Enums;
using server.Models;
using System.Security.Cryptography;

namespace server.Services;

public partial class DemoSeedService
{
    private async Task SeedStaffAsync()
    {
        EnsureDemoDatabase();

        var now = _businessDateProvider.GetUtcNow();

        var staffAccounts = new[]
        {
            new
            {
                Username = "sarah.mitchell",
                FirstName = "Sarah",
                LastName = "Mitchell",
                CreatedAt = now.AddDays(-45)
            },
            new
            {
                Username = "daniel.brooks",
                FirstName = "Daniel",
                LastName = "Brooks",
                CreatedAt = now.AddDays(-21)
            }
        };

        var createdCount = 0;

        foreach (var account in staffAccounts)
        {
            var normalizedUsername =
                AuthService.NormalizeUsername(account.Username);

            var exists = await _context.Users.AnyAsync(u =>
                u.NormalizedUsername == normalizedUsername);

            if (exists)
            {
                continue;
            }

            var user = new User
            {
                Username = account.Username,
                NormalizedUsername = normalizedUsername,

                FirstName = account.FirstName,
                LastName = account.LastName,

                Role = UserRole.Staff,
                IsActive = true,
                AuthVersion = 1,

                CreatedAt = account.CreatedAt,
                UpdatedAt = account.CreatedAt,
                LastLoginAt = null
            };

            // Generate a random password for the demo account.
            var password = Convert.ToBase64String(
                RandomNumberGenerator.GetBytes(32));

            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                password);

            _context.Users.Add(user);

            createdCount++;
        }

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Created {Count} demo staff accounts.",
            createdCount);
    }
}