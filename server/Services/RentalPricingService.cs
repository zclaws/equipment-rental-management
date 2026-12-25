using server.Models;
using server.Enums;
using server.DTOs.Rentals;

namespace server.Services;

public class RentalPricingService
{
  // Round monetary amounts to two decimal places
  public decimal RoundMoney(decimal amount)
  {
    return Math.Round(
        amount,
        2,
        MidpointRounding.AwayFromZero
    );
  }

  // Check whether a monetary amount can be represented
  // exactly using two decimal places
  public bool HasValidMoneyPrecision(decimal amount)
  {
    return amount == RoundMoney(amount);
  }

  // Calculate the inclusive scheduled rental duration
  public int CalculateScheduledDays(
      DateOnly startDate,
      DateOnly dueDate)
  {
    if (dueDate < startDate)
    {
      throw new ArgumentException(
          "The due date cannot be earlier than the start date.",
          nameof(dueDate)
      );
    }

    return dueDate.DayNumber - startDate.DayNumber + 1;
  }

  // Calculate the scheduled base rental cost
  public decimal CalculateBaseCost(
      DateOnly startDate,
      DateOnly dueDate,
      decimal dailyPrice)
  {
    if (dailyPrice < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(dailyPrice),
          "The daily price cannot be negative."
      );
    }

    if (!HasValidMoneyPrecision(dailyPrice))
    {
      throw new ArgumentException(
          "The daily price cannot contain more than " +
          "two significant decimal places.",
          nameof(dailyPrice)
      );
    }

    var scheduledDays = CalculateScheduledDays(
        startDate,
        dueDate
    );

    return RoundMoney(
        scheduledDays * dailyPrice
    );
  }

  // Validate the late fee multiplier
  private void ValidateLateFeeMultiplier(
      decimal lateFeeMultiplier)
  {
    if (lateFeeMultiplier < 1m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(lateFeeMultiplier),
          "The late fee multiplier must be at least 1.00."
      );
    }

    if (!HasValidMoneyPrecision(lateFeeMultiplier))
    {
      throw new ArgumentException(
          "The late fee multiplier cannot contain more " +
          "than two significant decimal places.",
          nameof(lateFeeMultiplier)
      );
    }
  }

  // Calculate the number of overdue calendar days
  public int CalculateOverdueDays(
      DateOnly dueDate,
      DateOnly effectiveDate)
  {
    return Math.Max(
        0,
        effectiveDate.DayNumber - dueDate.DayNumber
    );
  }

  // Calculate the current overdue rental charge
  public decimal CalculateCurrentLateFee(
      int overdueDays,
      decimal dailyPrice,
      decimal lateFeeMultiplier)
  {
    if (overdueDays < 0)
    {
      throw new ArgumentOutOfRangeException(
          nameof(overdueDays),
          "Overdue days cannot be negative."
      );
    }

    if (dailyPrice < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(dailyPrice),
          "The daily price cannot be negative."
      );
    }

    if (!HasValidMoneyPrecision(dailyPrice))
    {
      throw new ArgumentException(
          "The daily price cannot contain more than " +
          "two significant decimal places.",
          nameof(dailyPrice)
      );
    }

    ValidateLateFeeMultiplier(lateFeeMultiplier);

    return RoundMoney(
        overdueDays *
        dailyPrice *
        lateFeeMultiplier
    );
  }

  // Calculate overdue days based on the rental item's status
  public int CalculateItemOverdueDays(
      RentalItem item,
      DateOnly today)
  {
    ArgumentNullException.ThrowIfNull(item);

    switch (item.Status)
    {
      case RentalItemStatus.Reserved:
      case RentalItemStatus.Cancelled:
        return 0;

      case RentalItemStatus.Active:
        return CalculateOverdueDays(
            item.DueDate,
            today
        );

      case RentalItemStatus.Returned:
        if (!item.ReturnDate.HasValue)
        {
          throw new InvalidOperationException(
              "A returned rental item must have a return date."
          );
        }

        return CalculateOverdueDays(
            item.DueDate,
            item.ReturnDate.Value
        );

      default:
        throw new InvalidOperationException(
            $"Unsupported rental item status: {item.Status}."
        );
    }
  }

  // Calculate overdue days before extension approval
  public int CalculateHistoricalOverdueDays(
      DateOnly previousDueDate,
      DateOnly extensionDate)
  {
    return Math.Max(
        0,
        extensionDate.DayNumber -
        previousDueDate.DayNumber - 1
    );
  }

  // Calculate the historical surcharge for an extension
  public decimal CalculateExtensionLateSurcharge(
      int historicalOverdueDays,
      decimal dailyPrice,
      decimal lateFeeMultiplier)
  {
    if (historicalOverdueDays < 0)
    {
      throw new ArgumentOutOfRangeException(
          nameof(historicalOverdueDays),
          "Historical overdue days cannot be negative."
      );
    }

    if (dailyPrice < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(dailyPrice),
          "The daily price cannot be negative."
      );
    }

    if (!HasValidMoneyPrecision(dailyPrice))
    {
      throw new ArgumentException(
          "The daily price cannot contain more than " +
          "two significant decimal places.",
          nameof(dailyPrice)
      );
    }

    ValidateLateFeeMultiplier(lateFeeMultiplier);

    return RoundMoney(
        historicalOverdueDays *
        dailyPrice *
        (lateFeeMultiplier - 1m)
    );
  }

  // Sum historical overdue days from all extension records
  public int CalculateTotalHistoricalOverdueDays(
      RentalItem item)
  {
    ArgumentNullException.ThrowIfNull(item);

    return item.Extensions.Sum(
        extension => extension.OverdueDaysBeforeExtension
    );
  }

  // Sum the stored late surcharges from all extension records
  public decimal CalculateTotalExtensionLateSurcharge(
      RentalItem item)
  {
    ArgumentNullException.ThrowIfNull(item);

    return item.Extensions.Sum(
        extension => extension.LateSurcharge
    );
  }

  // Validate damage fee amount and reason
  public RentalValidationResult ValidateDamageFee(
      decimal damageFee,
      string? damageFeeReason)
  {
    if (damageFee < 0m)
    {
      return RentalValidationResult.InvalidRequest(
          "The damage fee cannot be negative."
      );
    }

    if (damageFee > 9999999999999999.99m)
    {
      return RentalValidationResult.InvalidRequest(
          "The damage fee exceeds the maximum supported amount."
      );
    }

    if (!HasValidMoneyPrecision(damageFee))
    {
      return RentalValidationResult.InvalidRequest(
          "The damage fee cannot contain more than " +
          "two significant decimal places."
      );
    }

    if (damageFee > 0m &&
        string.IsNullOrWhiteSpace(damageFeeReason))
    {
      return RentalValidationResult.InvalidRequest(
          "A reason is required when charging a damage fee."
      );
    }

    if (damageFeeReason != null &&
        damageFeeReason.Length > 1000)
    {
      return RentalValidationResult.InvalidRequest(
          "The damage fee reason cannot exceed 1000 characters."
      );
    }

    return RentalValidationResult.Success();
  }

  // Retrieve finalized financial amounts for a returned item
  private RentalItemCostResponse CalculateFinalizedItemCost(
      RentalItem item,
      DateOnly today)
  {
    if (!item.FinalBaseCost.HasValue ||
        !item.FinalLateFee.HasValue)
    {
      throw new InvalidOperationException(
          "A returned rental item must have finalized costs."
      );
    }

    var historicalOverdueDays =
        CalculateTotalHistoricalOverdueDays(item);

    var historicalSurcharge =
        CalculateTotalExtensionLateSurcharge(item);

    var currentLateFee =
        item.FinalLateFee.Value - historicalSurcharge;

    if (currentLateFee < 0m)
    {
      throw new InvalidOperationException(
          "The historical surcharge exceeds " +
          "the finalized late fee."
      );
    }

    return new RentalItemCostResponse
    {
      RentalItemId = item.Id,

      DailyPrice = item.DailyPrice,

      LateFeeMultiplier = item.LateFeeMultiplier,

      ScheduledDays = CalculateScheduledDays(
            item.StartDate,
            item.DueDate
        ),

      CurrentOverdueDays =
            CalculateItemOverdueDays(item, today),

      HistoricalOverdueDays =
            historicalOverdueDays,

      BaseCost = item.FinalBaseCost.Value,

      ExtensionLateSurcharge =
            historicalSurcharge,

      CurrentLateFee = currentLateFee,

      TotalLateFee = item.FinalLateFee.Value,

      DamageFee = item.DamageFee,

      TotalCost =
            item.FinalBaseCost.Value +
            item.FinalLateFee.Value +
            item.DamageFee,

      IsFinalized = true
    };
  }

  // Calculate the complete financial breakdown of a rental item
  public RentalItemCostResponse CalculateItemCost(
      RentalItem item,
      DateOnly today)
  {
    ArgumentNullException.ThrowIfNull(item);

    // Cancelled items have no financial charges
    if (item.Status == RentalItemStatus.Cancelled)
    {
      return new RentalItemCostResponse
      {
        RentalItemId = item.Id,
        DailyPrice = item.DailyPrice,
        LateFeeMultiplier = item.LateFeeMultiplier,

        ScheduledDays = CalculateScheduledDays(
              item.StartDate,
              item.DueDate
          ),

        CurrentOverdueDays = 0,
        HistoricalOverdueDays = 0,

        BaseCost = 0m,
        ExtensionLateSurcharge = 0m,
        CurrentLateFee = 0m,
        TotalLateFee = 0m,
        DamageFee = 0m,
        TotalCost = 0m,

        IsFinalized = true
      };
    }

    // Returned items use stored finalized costs
    if (item.Status == RentalItemStatus.Returned)
    {
      return CalculateFinalizedItemCost(
          item,
          today
      );
    }

    // Only reserved and active items have estimated costs
    if (item.Status != RentalItemStatus.Reserved &&
        item.Status != RentalItemStatus.Active)
    {
      throw new InvalidOperationException(
          $"Unsupported rental item status: {item.Status}."
      );
    }

    var scheduledDays = CalculateScheduledDays(
        item.StartDate,
        item.DueDate
    );

    var baseCost = CalculateBaseCost(
        item.StartDate,
        item.DueDate,
        item.DailyPrice
    );

    var currentOverdueDays =
        CalculateItemOverdueDays(item, today);

    var historicalOverdueDays =
        item.Status == RentalItemStatus.Active
            ? CalculateTotalHistoricalOverdueDays(item)
            : 0;

    var historicalSurcharge =
        item.Status == RentalItemStatus.Active
            ? CalculateTotalExtensionLateSurcharge(item)
            : 0m;

    var currentLateFee = CalculateCurrentLateFee(
        currentOverdueDays,
        item.DailyPrice,
        item.LateFeeMultiplier
    );

    var totalLateFee =
        historicalSurcharge + currentLateFee;

    return new RentalItemCostResponse
    {
      RentalItemId = item.Id,

      DailyPrice = item.DailyPrice,

      LateFeeMultiplier = item.LateFeeMultiplier,

      ScheduledDays = scheduledDays,

      CurrentOverdueDays = currentOverdueDays,

      HistoricalOverdueDays = historicalOverdueDays,

      BaseCost = baseCost,

      ExtensionLateSurcharge = historicalSurcharge,

      CurrentLateFee = currentLateFee,

      TotalLateFee = totalLateFee,

      DamageFee = 0m,

      TotalCost = baseCost + totalLateFee,

      IsFinalized = false
    };
  }

  // Finalize financial amounts during equipment return
  public RentalItemCostResponse FinalizeItemCost(
      RentalItem item,
      DateOnly returnDate,
      decimal damageFee,
      string? damageFeeReason)
  {
    ArgumentNullException.ThrowIfNull(item);

    if (item.Status != RentalItemStatus.Active)
    {
      throw new InvalidOperationException(
          "Only active rental items can have their costs finalized."
      );
    }

    if (!item.CheckoutDate.HasValue)
    {
      throw new InvalidOperationException(
          "The rental item does not have a checkout date."
      );
    }

    if (returnDate < item.CheckoutDate.Value)
    {
      throw new ArgumentException(
          "The return date cannot be earlier than the checkout date.",
          nameof(returnDate)
      );
    }

    if (item.FinalBaseCost.HasValue ||
        item.FinalLateFee.HasValue)
    {
      throw new InvalidOperationException(
          "The rental item already has finalized costs."
      );
    }

    var damageValidation = ValidateDamageFee(
        damageFee,
        damageFeeReason
    );

    if (!damageValidation.IsValid)
    {
      throw new ArgumentException(
          damageValidation.Message,
          nameof(damageFee)
      );
    }

    var cost = CalculateItemCost(
        item,
        returnDate
    );

    // Ensure finalized amounts fit numeric(18,2)
    const decimal maxStoredAmount =
        9999999999999999.99m;

    if (cost.BaseCost > maxStoredAmount ||
        cost.TotalLateFee > maxStoredAmount)
    {
      throw new InvalidOperationException(
          "The finalized rental costs exceed " +
          "the maximum supported amount."
      );
    }

    // Store finalized financial amounts
    item.FinalBaseCost = cost.BaseCost;
    item.FinalLateFee = cost.TotalLateFee;

    item.DamageFee = damageFee;

    item.DamageFeeReason =
        string.IsNullOrWhiteSpace(damageFeeReason)
            ? null
            : damageFeeReason.Trim();

    // Update the returned financial breakdown
    cost.DamageFee = damageFee;

    cost.TotalCost =
        cost.BaseCost +
        cost.TotalLateFee +
        cost.DamageFee;

    cost.IsFinalized = true;

    return cost;
  }

  // Calculate the total amount received for a rental
  public decimal CalculateTotalPayments(Rental rental)
  {
    ArgumentNullException.ThrowIfNull(rental);

    return rental.Payments.Sum(
        payment => payment.Amount
    );
  }

  // Calculate the total amount refunded for a rental
  public decimal CalculateTotalRefunds(Rental rental)
  {
    ArgumentNullException.ThrowIfNull(rental);

    return rental.Payments
        .SelectMany(payment => payment.Refunds)
        .Sum(refund => refund.Amount);
  }

  // Calculate the net amount received after refunds
  public decimal CalculateNetPayments(
      decimal totalPayments,
      decimal totalRefunds)
  {
    if (totalPayments < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(totalPayments),
          "Total payments cannot be negative."
      );
    }

    if (totalRefunds < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(totalRefunds),
          "Total refunds cannot be negative."
      );
    }

    if (totalRefunds > totalPayments)
    {
      throw new InvalidOperationException(
          "Total refunds cannot exceed total payments."
      );
    }

    return totalPayments - totalRefunds;
  }

  // Calculate the amount still owed by the customer
  public decimal CalculateOutstandingBalance(
      decimal totalCost,
      decimal netPayments)
  {
    if (totalCost < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(totalCost)
      );
    }

    if (netPayments < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(netPayments)
      );
    }

    return Math.Max(
        0m,
        totalCost - netPayments
    );
  }

  // Calculate the amount owed back to the customer
  public decimal CalculateRefundDue(
      decimal totalCost,
      decimal netPayments)
  {
    if (totalCost < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(totalCost)
      );
    }

    if (netPayments < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(netPayments)
      );
    }

    return Math.Max(
        0m,
        netPayments - totalCost
    );
  }

  // Determine the rental's current payment status
  public RentalPaymentStatus CalculatePaymentStatus(
      decimal totalCost,
      decimal netPayments)
  {
    if (totalCost < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(totalCost)
      );
    }

    if (netPayments < 0m)
    {
      throw new ArgumentOutOfRangeException(
          nameof(netPayments)
      );
    }

    if (netPayments > totalCost)
    {
      return RentalPaymentStatus.Overpaid;
    }

    if (totalCost == 0m)
    {
      return RentalPaymentStatus.NotRequired;
    }

    if (netPayments == 0m)
    {
      return RentalPaymentStatus.Unpaid;
    }

    if (netPayments < totalCost)
    {
      return RentalPaymentStatus.PartiallyPaid;
    }

    return RentalPaymentStatus.Paid;
  }

  // Calculate the complete financial summary of a rental
  public RentalFinancialSummaryResponse CalculateFinancialSummary(
      Rental rental,
      DateOnly today)
  {
    ArgumentNullException.ThrowIfNull(rental);

    if (rental.RentalItems.Count == 0)
    {
      throw new InvalidOperationException(
          "A rental must contain at least one rental item."
      );
    }

    // Calculate each rental item's financial breakdown
    var itemCosts = rental.RentalItems
        .Select(item => CalculateItemCost(item, today))
        .ToList();

    // Aggregate rental item costs
    var baseCost = itemCosts.Sum(
        cost => cost.BaseCost
    );

    var totalLateFee = itemCosts.Sum(
        cost => cost.TotalLateFee
    );

    var totalDamageFee = itemCosts.Sum(
        cost => cost.DamageFee
    );

    var totalCost =
        baseCost +
        totalLateFee +
        totalDamageFee;

    // Calculate payments and refunds
    var totalPayments =
        CalculateTotalPayments(rental);

    var totalRefunds =
        CalculateTotalRefunds(rental);

    var netPayments = CalculateNetPayments(
        totalPayments,
        totalRefunds
    );

    // Calculate outstanding balance and refund due
    var outstandingBalance =
        CalculateOutstandingBalance(
            totalCost,
            netPayments
        );

    var refundDue = CalculateRefundDue(
        totalCost,
        netPayments
    );

    // Determine payment status
    var paymentStatus = CalculatePaymentStatus(
        totalCost,
        netPayments
    );

    // Costs are finalized when all items are resolved
    var isFinalized = itemCosts.All(
        cost => cost.IsFinalized
    );

    return new RentalFinancialSummaryResponse
    {
      RentalId = rental.Id,

      BaseCost = baseCost,

      TotalLateFee = totalLateFee,

      TotalDamageFee = totalDamageFee,

      TotalCost = totalCost,

      TotalPayments = totalPayments,

      TotalRefunds = totalRefunds,

      NetPayments = netPayments,

      OutstandingBalance = outstandingBalance,

      RefundDue = refundDue,

      PaymentStatus = paymentStatus,

      IsFinalized = isFinalized,

      CalculatedAsOf = today
    };
  }
}