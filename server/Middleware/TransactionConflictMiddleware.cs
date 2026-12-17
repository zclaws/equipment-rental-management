using server.Services;

namespace server.Middleware;

public class TransactionConflictMiddleware
{
    private readonly RequestDelegate _next;

    public TransactionConflictMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (TransactionConflictException ex)
            when (!context.Response.HasStarted)
        {
            context.Response.StatusCode =
                StatusCodes.Status409Conflict;

            await context.Response.WriteAsJsonAsync(new
            {
                message = ex.Message
            });
        }
    }
}