using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using server.Models;

namespace server.Services;

public class LoginTimingProtection
{
    private readonly User _dummyUser = new();

    private readonly string _dummyPasswordHash;

    public LoginTimingProtection()
    {
        var passwordHasher = new PasswordHasher<User>();

        var randomPassword = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(32));

        _dummyPasswordHash = passwordHasher.HashPassword(
            _dummyUser,
            randomPassword);
    }

    public void VerifyDummyPassword(
        IPasswordHasher<User> passwordHasher,
        string password)
    {
        _ = passwordHasher.VerifyHashedPassword(
            _dummyUser,
            _dummyPasswordHash,
            password);
    }
}