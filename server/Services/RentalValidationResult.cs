using server.Enums;

namespace server.Services;

public sealed class RentalValidationResult
{
    public bool IsValid { get; }

    public RentalValidationError Error { get; }

    public string? Message { get; }

    private RentalValidationResult(
        bool isValid,
        RentalValidationError error,
        string? message)
    {
        IsValid = isValid;
        Error = error;
        Message = message;
    }

    public static RentalValidationResult Success()
    {
        return new RentalValidationResult(
            true,
            RentalValidationError.None,
            null
        );
    }

    public static RentalValidationResult InvalidRequest(
        string message)
    {
        return new RentalValidationResult(
            false,
            RentalValidationError.InvalidRequest,
            message
        );
    }

    public static RentalValidationResult NotFound(
        string message)
    {
        return new RentalValidationResult(
            false,
            RentalValidationError.NotFound,
            message
        );
    }

    public static RentalValidationResult Conflict(
        string message)
    {
        return new RentalValidationResult(
            false,
            RentalValidationError.Conflict,
            message
        );
    }
}