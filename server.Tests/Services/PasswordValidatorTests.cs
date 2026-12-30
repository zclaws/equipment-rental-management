
using server.Services;
using Xunit;

namespace server.Tests.Services;

public class PasswordValidatorTests
{
    // =========================
    // Required password
    // =========================

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Validate_MissingPassword_ReturnsError(
        string? password)
    {
        var result = PasswordValidator.Validate(password);

        Assert.Equal("Password is required.", result);
    }

    // =========================
    // Password length
    // =========================

    [Theory]
    [InlineData(11, false)]
    [InlineData(12, true)]
    [InlineData(13, true)]
    [InlineData(127, true)]
    [InlineData(128, true)]
    [InlineData(129, false)]
    public void Validate_ChecksPasswordLength(
        int length,
        bool expectedValid)
    {
        var password = "Aa1!" + new string('a', length - 4);

        var result = PasswordValidator.Validate(password);

        if (expectedValid)
        {
            Assert.Null(result);
        }
        else
        {
            Assert.Equal(
                "Password must be between 12 and 128 characters.",
                result
            );
        }
    }

    // =========================
    // Character requirements
    // =========================

    [Theory]
    [InlineData(
        "password123!",
        "Password must contain at least one uppercase letter.")]
    [InlineData(
        "PASSWORD123!",
        "Password must contain at least one lowercase letter.")]
    [InlineData(
        "PasswordTest!",
        "Password must contain at least one number.")]
    [InlineData(
        "Password1234",
        "Password must contain at least one special character.")]
    [InlineData(
        "Password123 ",
        "Password must contain at least one special character.")]
    public void Validate_MissingCharacterRequirement_ReturnsError(
        string password,
        string expectedError)
    {
        var result = PasswordValidator.Validate(password);

        Assert.Equal(expectedError, result);
    }

    // =========================
    // Valid passwords
    // =========================

    [Theory]
    [InlineData("Password123!")]
    [InlineData("SecurePass2026@")]
    [InlineData("StrongPassword1#")]
    [InlineData("StrongPassword1+")]
    [InlineData("My Password123!")]
    public void Validate_ValidPassword_ReturnsNull(
        string password)
    {
        var result = PasswordValidator.Validate(password);

        Assert.Null(result);
    }

    // =========================
    // Validation priority
    // =========================

    [Theory]
    [InlineData(
        "abc",
        "Password must be between 12 and 128 characters.")]
    [InlineData(
        "abcdefghijkl",
        "Password must contain at least one uppercase letter.")]
    [InlineData(
        "ABCDEFGHIJKL",
        "Password must contain at least one lowercase letter.")]
    [InlineData(
        "Abcdefghijkl",
        "Password must contain at least one number.")]
    public void Validate_MultipleViolations_ReturnsFirstError(
        string password,
        string expectedError)
    {
        var result = PasswordValidator.Validate(password);

        Assert.Equal(expectedError, result);
    }
}
