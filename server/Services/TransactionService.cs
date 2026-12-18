using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using server.Data;

namespace server.Services;

public class TransactionService
{
    private readonly AppDbContext _context;

    public TransactionService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<T> ExecuteAsync<T>(
        Func<Task<T>> operation)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable
            );

        try
        {
            var result = await operation();

            await transaction.CommitAsync();

            return result;
        }
        catch (PostgresException ex)
            when (IsConcurrencyConflict(ex))
        {
            throw new TransactionConflictException(ex);
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg &&
                  IsConcurrencyConflict(pg))
        {
            throw new TransactionConflictException(ex);
        }
    }

    private static bool IsConcurrencyConflict(
        PostgresException exception)
    {
        return exception.SqlState is "40001" or "40P01"
            || (exception.SqlState == "23505"
                && exception.ConstraintName is
                    "IX_Rentals_OneActivePerCustomer"
                    or "IX_Categories_UniqueName"
                    or "IX_EquipmentUnits_EquipmentId_UnitNumber"
                    or "IX_EquipmentUnits_AssetTag"
                    or "IX_Customers_UniqueEmail"
                    or "IX_Customers_UniquePhone");
    }
}