using server.Enums;

namespace server.Services;

public sealed class RentalServiceResult<T>
    where T : class
{
  public bool IsSuccess { get; }

  public T? Data { get; }

  public RentalValidationError Error { get; }

  public string? Message { get; }

  private RentalServiceResult(
      bool isSuccess,
      T? data,
      RentalValidationError error,
      string? message)
  {
    IsSuccess = isSuccess;
    Data = data;
    Error = error;
    Message = message;
  }

  public static RentalServiceResult<T> Success(T data)
  {
    ArgumentNullException.ThrowIfNull(data);

    return new RentalServiceResult<T>(
        true,
        data,
        RentalValidationError.None,
        null
    );
  }

  public static RentalServiceResult<T> Failure(
      RentalValidationResult validation)
  {
    ArgumentNullException.ThrowIfNull(validation);

    if (validation.IsValid)
    {
      throw new ArgumentException(
          "A successful validation cannot be " +
          "converted into a failed service result.",
          nameof(validation)
      );
    }

    return new RentalServiceResult<T>(
        false,
        null,
        validation.Error,
        validation.Message
    );
  }

  public static RentalServiceResult<T> InvalidRequest(
      string message)
  {
    return Failure(
        RentalValidationResult.InvalidRequest(message)
    );
  }

  public static RentalServiceResult<T> NotFound(
      string message)
  {
    return Failure(
        RentalValidationResult.NotFound(message)
    );
  }

  public static RentalServiceResult<T> Conflict(
      string message)
  {
    return Failure(
        RentalValidationResult.Conflict(message)
    );
  }

  // Convert a failed result into another service result type
  public RentalServiceResult<TResponse>
      ConvertFailure<TResponse>()
      where TResponse : class
  {
    if (IsSuccess)
    {
      throw new InvalidOperationException(
          "A successful result cannot be converted " +
          "into a failed result."
      );
    }

    return Error switch
    {
      RentalValidationError.InvalidRequest =>
          RentalServiceResult<TResponse>
              .InvalidRequest(Message!),

      RentalValidationError.NotFound =>
          RentalServiceResult<TResponse>
              .NotFound(Message!),

      RentalValidationError.Conflict =>
          RentalServiceResult<TResponse>
              .Conflict(Message!),

      _ => throw new InvalidOperationException(
          "Unsupported rental validation error."
      )
    };
  }
}