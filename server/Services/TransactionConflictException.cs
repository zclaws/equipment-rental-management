namespace server.Services;

public class TransactionConflictException : Exception
{
    public TransactionConflictException(Exception innerException)
        : base(
            "Another staff member modified related records. " +
            "Please refresh and try again.",
            innerException)
    {
    }
}