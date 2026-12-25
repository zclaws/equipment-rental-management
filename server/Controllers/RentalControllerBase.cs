using Microsoft.AspNetCore.Mvc;
using server.Enums;
using server.Services;

namespace server.Controllers;

public abstract class RentalControllerBase : ControllerBase
{
    // Convert a service result into an HTTP response
    protected IActionResult HandleResult<T>(
        RentalServiceResult<T> result)
        where T : class
    {
        if (result.IsSuccess)
        {
            return Ok(result.Data);
        }

        return HandleFailure(result);
    }

    // Convert a failed service result into an HTTP error
    protected IActionResult HandleFailure<T>(
        RentalServiceResult<T> result)
        where T : class
    {
        if (result.IsSuccess)
        {
            throw new InvalidOperationException(
                "A successful result cannot be " +
                "handled as a failure."
            );
        }

        var error = new
        {
            message = result.Message
        };

        return result.Error switch
        {
            RentalValidationError.InvalidRequest =>
                BadRequest(error),

            RentalValidationError.NotFound =>
                NotFound(error),

            RentalValidationError.Conflict =>
                Conflict(error),

            _ => throw new InvalidOperationException(
                "Unsupported rental service error."
            )
        };
    }
}