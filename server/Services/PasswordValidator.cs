namespace server.Services;

public static class PasswordValidator
{
    public const int MinLength = 12;
    public const int MaxLength = 128;

    public static string? Validate(string? password)
    {
        if (string.IsNullOrWhiteSpace(password))
        {
            return "Password is required.";
        }

        if (password.Length < MinLength ||
            password.Length > MaxLength)
        {
            return $"Password must be between {MinLength} " +
                   $"and {MaxLength} characters.";
        }

        if (!password.Any(char.IsUpper))
        {
            return "Password must contain at least one uppercase letter.";
        }

        if (!password.Any(char.IsLower))
        {
            return "Password must contain at least one lowercase letter.";
        }

        if (!password.Any(char.IsDigit))
        {
            return "Password must contain at least one number.";
        }

        if (!password.Any(c =>
            char.IsPunctuation(c) || char.IsSymbol(c)))
        {
            return "Password must contain at least one special character.";
        }

        return null;
    }
}