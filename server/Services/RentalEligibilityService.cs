using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Enums;
using server.DTOs.Rentals;

namespace server.Services;

public class RentalEligibilityService
{
  private readonly AppDbContext _context;
  private readonly RentalPricingService _pricingService;

  public RentalEligibilityService(
      AppDbContext context,
      RentalPricingService pricingService)
  {
    _context = context;
    _pricingService = pricingService;
  }

  // Check whether a customer exists
  public async Task<bool> CustomerExistsAsync(
      int customerId)
  {
    return await _context.Customers
        .AnyAsync(c => c.Id == customerId);
  }

  // Validate the customer's stored eligibility status
  public async Task<RentalValidationResult>
      ValidateCustomerStatusAsync(
          int customerId)
  {
    if (customerId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid customer ID is required."
      );
    }

    var customer = await _context.Customers
        .AsNoTracking()
        .Where(c => c.Id == customerId)
        .Select(c => new
        {
          c.Id,
          c.IsActive
        })
        .FirstOrDefaultAsync();

    if (customer == null)
    {
      return RentalValidationResult.NotFound(
          "Customer not found."
      );
    }

    if (!customer.IsActive)
    {
      return RentalValidationResult.Conflict(
          "This customer is restricted from borrowing equipment."
      );
    }

    return RentalValidationResult.Success();
  }

  // Build a query for the customer's overdue rental items
  private IQueryable<Models.RentalItem> GetOverdueItemsQuery(
      int customerId,
      DateOnly today)
  {
    return _context.RentalItems
        .AsNoTracking()
        .Where(ri =>
            ri.Rental!.CustomerId == customerId &&
            ri.Status == RentalItemStatus.Active &&
            ri.DueDate < today
        );
  }

  // Check whether the customer has any overdue items
  public async Task<bool> HasOverdueItemsAsync(
      int customerId,
      DateOnly today)
  {
    return await GetOverdueItemsQuery(
        customerId,
        today
    ).AnyAsync();
  }

  // Count the customer's overdue rental items
  public async Task<int> GetOverdueItemCountAsync(
      int customerId,
      DateOnly today)
  {
    return await GetOverdueItemsQuery(
        customerId,
        today
    ).CountAsync();
  }

  // Validate that the customer has no overdue items
  public async Task<RentalValidationResult>
      ValidateNoOverdueItemsAsync(
          int customerId,
          DateOnly today)
  {
    var hasOverdueItems = await HasOverdueItemsAsync(
        customerId,
        today
    );

    if (hasOverdueItems)
    {
      return RentalValidationResult.Conflict(
          "This customer has overdue rental items. " +
          "Resolve the overdue items before borrowing " +
          "additional equipment."
      );
    }

    return RentalValidationResult.Success();
  }

  // Retrieve the customer's existing active rental ID
  public async Task<int?> GetActiveRentalIdAsync(
      int customerId)
  {
    return await _context.Rentals
        .AsNoTracking()
        .Where(r =>
            r.CustomerId == customerId &&
            r.Status == RentalStatus.Active
        )
        .Select(r => (int?)r.Id)
        .FirstOrDefaultAsync();
  }

  // Check whether the customer has an active rental
  public async Task<bool> HasActiveRentalAsync(
      int customerId)
  {
    return await _context.Rentals
        .AnyAsync(r =>
            r.CustomerId == customerId &&
            r.Status == RentalStatus.Active
        );
  }

  // Validate that the customer can open another rental
  // based on the one-active-rental rule
  public async Task<RentalValidationResult>
      ValidateNoActiveRentalAsync(
          int customerId)
  {
    var activeRentalId = await GetActiveRentalIdAsync(
        customerId
    );

    if (activeRentalId.HasValue)
    {
      return RentalValidationResult.Conflict(
          $"This customer already has an active rental " +
          $"(RNT-{activeRentalId.Value:D6}). " +
          "Add equipment to the existing rental instead."
      );
    }

    return RentalValidationResult.Success();
  }

  // Calculate outstanding balances from completed rentals
  public async Task<decimal>
      GetOutstandingCompletedRentalBalanceAsync(
          int customerId)
  {
    var completedRentals = await _context.Rentals
        .AsNoTracking()
        .Where(r =>
            r.CustomerId == customerId &&
            r.Status == RentalStatus.Completed
        )
        .Select(r => new
        {
          TotalCost = r.RentalItems
                .Where(ri =>
                    ri.Status == RentalItemStatus.Returned
                )
                .Sum(ri =>
                    (decimal?)(
                        (ri.FinalBaseCost ?? 0m) +
                        (ri.FinalLateFee ?? 0m) +
                        ri.DamageFee
                    )
                ) ?? 0m,

          TotalPayments = r.Payments
                .Sum(p =>
                    (decimal?)p.Amount
                ) ?? 0m,

          TotalRefunds = r.Payments
                .SelectMany(p => p.Refunds)
                .Sum(refund =>
                    (decimal?)refund.Amount
                ) ?? 0m,

          HasMissingFinalCosts = r.RentalItems
                .Any(ri =>
                    ri.Status == RentalItemStatus.Returned &&
                    (
                        ri.FinalBaseCost == null ||
                        ri.FinalLateFee == null
                    )
                )
        })
        .ToListAsync();

    decimal totalOutstandingBalance = 0m;

    foreach (var rental in completedRentals)
    {
      if (rental.HasMissingFinalCosts)
      {
        throw new InvalidOperationException(
            "A completed rental contains an item " +
            "with missing finalized costs."
        );
      }

      var netPayments =
          _pricingService.CalculateNetPayments(
              rental.TotalPayments,
              rental.TotalRefunds
          );

      var outstandingBalance =
          _pricingService.CalculateOutstandingBalance(
              rental.TotalCost,
              netPayments
          );

      totalOutstandingBalance += outstandingBalance;
    }

    return totalOutstandingBalance;
  }

  // Check whether the customer has completed rental debt
  public async Task<bool>
      HasOutstandingCompletedRentalBalanceAsync(
          int customerId)
  {
    var outstandingBalance =
        await GetOutstandingCompletedRentalBalanceAsync(
            customerId
        );

    return outstandingBalance > 0m;
  }

  // Validate that the customer has no completed rental debt
  public async Task<RentalValidationResult>
      ValidateNoCompletedRentalDebtAsync(
          int customerId)
  {
    var outstandingBalance =
        await GetOutstandingCompletedRentalBalanceAsync(
            customerId
        );

    if (outstandingBalance > 0m)
    {
      return RentalValidationResult.Conflict(
          "This customer has an outstanding balance of " +
          $"CAD {outstandingBalance:F2} from completed rentals. " +
          "Settle the outstanding balance before borrowing " +
          "additional equipment."
      );
    }

    return RentalValidationResult.Success();
  }

  // Calculate the customer's complete rental eligibility
  public async Task<RentalEligibilityResponse?>
      GetEligibilityAsync(
          int customerId,
          DateOnly today)
  {
    var customer = await _context.Customers
        .AsNoTracking()
        .Where(c => c.Id == customerId)
        .Select(c => new
        {
          c.Id,
          c.IsActive
        })
        .FirstOrDefaultAsync();

    if (customer == null)
    {
      return null;
    }

    var hasOverdueItems =
        await HasOverdueItemsAsync(
            customerId,
            today
        );

    var activeRentalId =
        await GetActiveRentalIdAsync(customerId);

    var outstandingBalance =
        await GetOutstandingCompletedRentalBalanceAsync(
            customerId
        );

    var hasCompletedDebt =
        outstandingBalance > 0m;

    var hasActiveRental =
        activeRentalId.HasValue;

    // Manual restrictions and completed debt block
    // all borrowing-related modifications.
    var canModifyRental =
        customer.IsActive &&
        !hasCompletedDebt;

    // Overdue items introduce additional restrictions.
    var canBorrow =
        canModifyRental &&
        !hasOverdueItems;

    var restrictionReasons = new List<string>();

    if (!customer.IsActive)
    {
      restrictionReasons.Add(
          "Customer is restricted from borrowing equipment."
      );
    }

    if (hasOverdueItems)
    {
      restrictionReasons.Add(
          "Customer has overdue rental items."
      );
    }

    if (hasCompletedDebt)
    {
      restrictionReasons.Add(
          "Customer has an outstanding completed rental " +
          $"balance of CAD {outstandingBalance:F2}."
      );
    }

    if (hasActiveRental)
    {
      restrictionReasons.Add(
          "Customer already has an active rental " +
          $"(RNT-{activeRentalId!.Value:D6})."
      );
    }

    return new RentalEligibilityResponse
    {
      CustomerId = customer.Id,

      IsCustomerActive = customer.IsActive,

      HasOverdueItems = hasOverdueItems,

      HasOutstandingCompletedRentalBalance =
            hasCompletedDebt,

      OutstandingCompletedRentalBalance =
            outstandingBalance,

      HasActiveRental = hasActiveRental,

      ActiveRentalId = activeRentalId,

      CanCreateRental =
            canBorrow && !hasActiveRental,

      CanAddItems =
            canBorrow && hasActiveRental,

      CanCheckout =
            canBorrow && hasActiveRental,

      CanReschedule =
            canModifyRental && hasActiveRental,

      CanReplace =
            canModifyRental && hasActiveRental,

      CanExtend =
            canBorrow && hasActiveRental,

      CanExtendOverdue =
            canModifyRental &&
            hasActiveRental &&
            hasOverdueItems,

      RestrictionReasons = restrictionReasons
    };
  }

  // Validate customer eligibility for a specific rental operation
  public async Task<RentalValidationResult>
      ValidateOperationAsync(
          int customerId,
          RentalOperation operation,
          DateOnly today)
  {
    if (customerId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid customer ID is required."
      );
    }

    if (!Enum.IsDefined(operation))
    {
      return RentalValidationResult.InvalidRequest(
          "Invalid rental operation."
      );
    }

    var eligibility = await GetEligibilityAsync(
        customerId,
        today
    );

    if (eligibility == null)
    {
      return RentalValidationResult.NotFound(
          "Customer not found."
      );
    }

    // Manual restrictions take priority
    if (!eligibility.IsCustomerActive)
    {
      return RentalValidationResult.Conflict(
          "This customer is restricted from borrowing equipment."
      );
    }

    // Completed rental debt blocks borrowing-related operations
    if (eligibility.HasOutstandingCompletedRentalBalance)
    {
      return RentalValidationResult.Conflict(
          "This customer has an outstanding completed rental " +
          "balance of CAD " +
          $"{eligibility.OutstandingCompletedRentalBalance:F2}. " +
          "Settle the outstanding balance before continuing."
      );
    }

    // Check overdue restrictions
    if (eligibility.HasOverdueItems &&
        operation is (
            RentalOperation.CreateRental or
            RentalOperation.AddItems or
            RentalOperation.Checkout or
            RentalOperation.Extend
        ))
    {
      return RentalValidationResult.Conflict(
          "This customer has overdue rental items. " +
          "Resolve the overdue items before continuing."
      );
    }

    // Creating a rental requires no existing active rental
    if (operation == RentalOperation.CreateRental &&
        eligibility.HasActiveRental)
    {
      return RentalValidationResult.Conflict(
          "This customer already has an active rental " +
          $"(RNT-{eligibility.ActiveRentalId!.Value:D6}). " +
          "Add equipment to the existing rental instead."
      );
    }

    // Other borrowing operations require an active rental
    if (operation != RentalOperation.CreateRental &&
        !eligibility.HasActiveRental)
    {
      return RentalValidationResult.Conflict(
          "This customer does not have an active rental."
      );
    }

    var isAllowed = operation switch
    {
      RentalOperation.CreateRental =>
          eligibility.CanCreateRental,

      RentalOperation.AddItems =>
          eligibility.CanAddItems,

      RentalOperation.Checkout =>
          eligibility.CanCheckout,

      RentalOperation.Reschedule =>
          eligibility.CanReschedule,

      RentalOperation.Replace =>
          eligibility.CanReplace,

      RentalOperation.Extend =>
          eligibility.CanExtend,

      RentalOperation.ExtendOverdue =>
          eligibility.CanExtendOverdue,

      _ => false
    };

    if (!isAllowed)
    {
      return RentalValidationResult.Conflict(
          "The customer is not eligible for " +
          "the requested rental operation."
      );
    }

    return RentalValidationResult.Success();
  }
}