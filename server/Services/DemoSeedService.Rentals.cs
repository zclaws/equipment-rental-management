using Microsoft.EntityFrameworkCore;
using server.Enums;
using server.Models;

namespace server.Services;

public partial class DemoSeedService
{
    private async Task SeedRentalsAsync()
    {
        var today = _businessDateProvider.GetToday();

        var customers = await _context.Customers
            .Where(c => c.IsActive)
            .OrderBy(c => c.Id)
            .ToListAsync();

        var units = await _context.EquipmentUnits
            .Include(u => u.Equipment)
            .ToListAsync();

        var rentals = new List<Rental>();

        // Find a specific physical equipment unit.
        EquipmentUnit Unit(string name, int number = 1)
        {
            return units.Single(u =>
                u.Equipment!.Name == name &&
                u.UnitNumber == number);
        }

        // =========================
        // Completed rentals
        // =========================

        rentals.Add(CreateCompletedRental(
            customers[0],
            today.AddDays(-12),
            today.AddDays(-10),
            today.AddDays(-10),
            new[] { Unit("2-Person Tent") },
            PaymentMethod.CreditCard));

        rentals.Add(CreateCompletedRental(
            customers[1],
            today.AddDays(-9),
            today.AddDays(-7),
            today.AddDays(-7),
            new[]
            {
                Unit("Sleeping Bag"),
                Unit("Camping Stove")
            },
            PaymentMethod.DebitCard));

        // Returned two days late.
        rentals.Add(CreateCompletedRental(
            customers[2],
            today.AddDays(-10),
            today.AddDays(-7),
            today.AddDays(-5),
            new[] { Unit("Hiking Backpack") },
            PaymentMethod.CreditCard));

        // Returned with damage requiring maintenance.
        rentals.Add(CreateCompletedRental(
            customers[3],
            today.AddDays(-8),
            today.AddDays(-5),
            today.AddDays(-5),
            new[] { Unit("Mountain Bike", 4) },
            PaymentMethod.CreditCard,
            damageFee: 45m,
            damageReason: "Damaged rear derailleur.",
            maintenanceRequired: true));

        rentals.Add(CreateCompletedRental(
            customers[4],
            today.AddDays(-18),
            today.AddDays(-15),
            today.AddDays(-15),
            new[]
            {
                Unit("Snowshoes"),
                Unit("Trekking Poles")
            },
            PaymentMethod.Cash));

        // Historical rental from the previous month.
        rentals.Add(CreateCompletedRental(
            customers[5],
            today.AddMonths(-1).AddDays(-5),
            today.AddMonths(-1).AddDays(-2),
            today.AddMonths(-1).AddDays(-2),
            new[] { Unit("Single Kayak") },
            PaymentMethod.ETransfer));

        rentals.Add(CreateCompletedRental(
            customers[6],
            today.AddMonths(-2),
            today.AddMonths(-2).AddDays(3),
            today.AddMonths(-2).AddDays(3),
            new[]
            {
                Unit("4-Person Tent"),
                Unit("Sleeping Bag", 2)
            },
            PaymentMethod.CreditCard));

        // Completed rental with an outstanding balance.
        rentals.Add(CreateCompletedRental(
            customers[7],
            today.AddDays(-6),
            today.AddDays(-3),
            today.AddDays(-3),
            new[] { Unit("Hiking GPS") },
            PaymentMethod.DebitCard,
            paymentFraction: 0.5m));

        // =========================
        // Upcoming reservations
        // =========================

        rentals.Add(CreateReservedRental(
            customers[0],
            today.AddDays(2),
            today.AddDays(5),
            new[]
            {
                Unit("4-Person Tent"),
                Unit("Sleeping Bag")
            },
            paymentFraction: 0.5m));

        rentals.Add(CreateReservedRental(
            customers[1],
            today.AddDays(4),
            today.AddDays(6),
            new[] { Unit("Snowshoes") },
            paymentFraction: 1m));

        rentals.Add(CreateReservedRental(
            customers[2],
            today.AddDays(7),
            today.AddDays(10),
            new[]
            {
                Unit("Mountain Bike"),
                Unit("Cycling Helmet")
            }));

        rentals.Add(CreateReservedRental(
            customers[3],
            today.AddDays(10),
            today.AddDays(13),
            new[] { Unit("Hiking GPS") }));

        rentals.Add(CreateReservedRental(
            customers[16],
            today.AddDays(5),
            today.AddDays(8),
            new[] { Unit("Paddleboard", 2) },
            paymentFraction: 0.5m));

        // =========================
        // Reservations starting today
        // =========================

        rentals.Add(CreateReservedRental(
            customers[4],
            today,
            today.AddDays(2),
            new[]
            {
                Unit("Cross-Country Skis"),
                Unit("Cross-Country Skis", 2)
            },
            paymentFraction: 1m));

        rentals.Add(CreateReservedRental(
            customers[5],
            today,
            today.AddDays(3),
            new[] { Unit("2-Person Tent", 2) },
            paymentFraction: 0.5m));

        // =========================
        // Currently borrowed
        // =========================

        rentals.Add(CreateActiveRental(
            customers[6],
            today.AddDays(-2),
            today.AddDays(3),
            new[]
            {
                Unit("4-Person Tent", 2),
                Unit("Sleeping Bag", 3)
            },
            paymentFraction: 1m));

        rentals.Add(CreateActiveRental(
            customers[7],
            today.AddDays(-3),
            today.AddDays(2),
            new[] { Unit("Hiking Backpack", 2) },
            paymentFraction: 0.5m));

        rentals.Add(CreateActiveRental(
            customers[8],
            today.AddDays(-1),
            today.AddDays(4),
            new[]
            {
                Unit("Hybrid Bike"),
                Unit("Cycling Helmet", 2)
            }));

        // Active rental with an extension.
        var extendedRental = CreateActiveRental(
            customers[9],
            today.AddDays(-6),
            today.AddDays(3),
            new[] { Unit("Snowshoes", 2) });

        var extendedItem =
            extendedRental.RentalItems.Single();

        var previousDueDate = today.AddDays(-3);
        var extensionDate = today.AddDays(-1);

        var historicalOverdueDays =
            _rentalPricingService
                .CalculateHistoricalOverdueDays(
                    previousDueDate,
                    extensionDate);

        extendedItem.Extensions.Add(
            new RentalItemExtension
            {
                PreviousDueDate = previousDueDate,
                NewDueDate = extendedItem.DueDate,
                ExtensionDate = extensionDate,

                OverdueDaysBeforeExtension =
                    historicalOverdueDays,

                LateSurcharge =
                    _rentalPricingService
                        .CalculateExtensionLateSurcharge(
                            historicalOverdueDays,
                            extendedItem.DailyPrice,
                            extendedItem.LateFeeMultiplier),

                Reason = "Customer requested additional rental days.",

                ExtendedAt = DemoTimestamp(extensionDate)
            });

        extendedItem.UpdatedAt =
            DemoTimestamp(extensionDate);

        extendedRental.UpdatedAt =
            DemoTimestamp(extensionDate);

        AddDemoPayment(
            extendedRental,
            _rentalPricingService.CalculateBaseCost(
                extendedItem.StartDate,
                previousDueDate,
                extendedItem.DailyPrice),
            PaymentMethod.CreditCard,
            extendedRental.CreatedAt);

        rentals.Add(extendedRental);

        rentals.Add(CreateActiveRental(
            customers[14],
            today.AddDays(-2),
            today,
            new[] { Unit("Life Jacket", 3) },
            paymentFraction: 1m));

        // =========================
        // Rentals due today
        // =========================

        rentals.Add(CreateActiveRental(
            customers[10],
            today.AddDays(-3),
            today,
            new[] { Unit("Camping Stove", 2) },
            paymentFraction: 1m));

        rentals.Add(CreateActiveRental(
            customers[11],
            today.AddDays(-2),
            today,
            new[]
            {
                Unit("Trekking Poles", 2),
                Unit("Hiking Backpack", 3)
            },
            paymentFraction: 0.5m));

        // =========================
        // Overdue rentals
        // =========================

        rentals.Add(CreateActiveRental(
            customers[12],
            today.AddDays(-5),
            today.AddDays(-1),
            new[] { Unit("Mountain Bike", 2) },
            paymentFraction: 1m));

        rentals.Add(CreateActiveRental(
            customers[13],
            today.AddDays(-6),
            today.AddDays(-2),
            new[] { Unit("2-Person Tent", 3) },
            paymentFraction: 0.5m));

        // =========================
        // Missed pickup
        // =========================

        rentals.Add(CreateReservedRental(
            customers[17],
            today.AddDays(-1),
            today.AddDays(2),
            new[] { Unit("Life Jacket", 2) },
            paymentFraction: 0.5m));

        // =========================
        // Cancelled rentals
        // =========================

        // Fully cancelled reservation with a full refund.
        rentals.Add(CreateCancelledRental(
            customers[14],
            today.AddDays(-4),
            today.AddDays(-1),
            today.AddDays(-5),
            Unit("Paddleboard"),
            RentalCancellationReason.CustomerRequest,
            refundFraction: 1m));

        // Cancelled reservation with a partial refund
        // and a remaining refund due.
        rentals.Add(CreateCancelledRental(
            customers[15],
            today.AddDays(2),
            today.AddDays(5),
            today.AddDays(-1),
            Unit("Tandem Kayak"),
            RentalCancellationReason.CustomerRequest,
            refundFraction: 0.5m));

        // =========================
        // Validate and save
        // =========================

        foreach (var rental in rentals)
        {
            _rentalPricingService
                .CalculateFinancialSummary(rental, today);
        }

        _context.Rentals.AddRange(rentals);

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Created {Count} demo rentals.",
            rentals.Count);
    }

    // =========================
    // Rental creation helpers
    // =========================

    private Rental CreateDemoRental(
        Customer customer,
        DateOnly createdDate)
    {
        var createdAt = DemoTimestamp(createdDate);

        // Ensure the customer existed before the rental.
        if (customer.CreatedAt > createdAt)
        {
            customer.CreatedAt = createdAt.AddDays(-7);
        }

        return new Rental
        {
            CustomerId = customer.Id,
            Status = RentalStatus.Active,
            CreatedAt = createdAt,
            UpdatedAt = createdAt
        };
    }

    private RentalItem CreateDemoItem(
        EquipmentUnit unit,
        DateOnly startDate,
        DateOnly dueDate,
        DateTime createdAt)
    {
        // Ensure the inventory record existed before the rental.
        if (unit.CreatedAt > createdAt)
        {
            unit.CreatedAt = createdAt.AddDays(-1);
        }

        if (unit.Equipment!.CreatedAt > createdAt)
        {
            unit.Equipment.CreatedAt = createdAt.AddDays(-1);
        }

        return new RentalItem
        {
            EquipmentUnitId = unit.Id,

            Status = RentalItemStatus.Reserved,

            StartDate = startDate,
            DueDate = dueDate,

            DailyPrice = unit.Equipment.DailyPrice,
            LateFeeMultiplier = 1.50m,

            CreatedAt = createdAt,
            UpdatedAt = createdAt
        };
    }

    private Rental CreateReservedRental(
        Customer customer,
        DateOnly startDate,
        DateOnly dueDate,
        EquipmentUnit[] units,
        decimal paymentFraction = 0m)
    {
        var today = _businessDateProvider.GetToday();

        var createdDate =
            startDate.AddDays(-3) > today
                ? today
                : startDate.AddDays(-3);

        var rental = CreateDemoRental(
            customer,
            createdDate);

        foreach (var unit in units)
        {
            rental.RentalItems.Add(
                CreateDemoItem(
                    unit,
                    startDate,
                    dueDate,
                    rental.CreatedAt));
        }

        AddFractionalPayment(
            rental,
            paymentFraction,
            PaymentMethod.CreditCard,
            rental.CreatedAt);

        return rental;
    }

    private Rental CreateActiveRental(
        Customer customer,
        DateOnly startDate,
        DateOnly dueDate,
        EquipmentUnit[] units,
        decimal paymentFraction = 0m)
    {
        var rental = CreateDemoRental(
            customer,
            startDate.AddDays(-1));

        foreach (var unit in units)
        {
            if (unit.Status != EquipmentUnitStatus.Available)
            {
                throw new InvalidOperationException(
                    $"Unit {unit.AssetTag} is not available.");
            }

            var item = CreateDemoItem(
                unit,
                startDate,
                dueDate,
                rental.CreatedAt);

            item.Status = RentalItemStatus.Active;
            item.CheckoutDate = startDate;
            item.CheckoutCondition = unit.Condition;
            item.CheckoutNotes = "Equipment inspected at pickup.";
            item.UpdatedAt = DemoTimestamp(startDate);

            unit.Status = EquipmentUnitStatus.Rented;
            unit.UpdatedAt = DemoTimestamp(startDate);

            rental.RentalItems.Add(item);
        }

        rental.UpdatedAt = DemoTimestamp(startDate);

        // Charge a fraction of the original scheduled cost,
        // excluding any late fees accumulated afterward.
        AddFractionalPayment(
            rental,
            paymentFraction,
            PaymentMethod.DebitCard,
            DemoTimestamp(startDate));

        return rental;
    }

    private Rental CreateCompletedRental(
        Customer customer,
        DateOnly startDate,
        DateOnly dueDate,
        DateOnly returnDate,
        EquipmentUnit[] units,
        PaymentMethod paymentMethod,
        decimal paymentFraction = 1m,
        decimal damageFee = 0m,
        string? damageReason = null,
        bool maintenanceRequired = false)
    {
        var rental = CreateDemoRental(
            customer,
            startDate.AddDays(-2));

        var completedAt = DemoTimestamp(returnDate);

        foreach (var unit in units)
        {
            var item = CreateDemoItem(
                unit,
                startDate,
                dueDate,
                rental.CreatedAt);

            item.Status = RentalItemStatus.Active;
            item.CheckoutDate = startDate;

            item.CheckoutCondition =
                maintenanceRequired
                    ? EquipmentCondition.Good
                    : unit.Condition;

            item.CheckoutNotes =
                "Equipment inspected at pickup.";

            // Reuse the actual rental pricing logic.
            _rentalPricingService.FinalizeItemCost(
                item,
                returnDate,
                damageFee,
                damageReason);

            item.Status = RentalItemStatus.Returned;
            item.ReturnDate = returnDate;

            item.ReturnCondition =
                maintenanceRequired
                    ? EquipmentCondition.Poor
                    : item.CheckoutCondition;

            item.ReturnNotes =
                maintenanceRequired
                    ? "Equipment requires repair before next rental."
                    : "Equipment returned and inspected.";

            item.MaintenanceRequiredOnReturn =
                maintenanceRequired;

            item.UpdatedAt = completedAt;

            if (maintenanceRequired)
            {
                unit.Condition = EquipmentCondition.Poor;
                unit.Status = EquipmentUnitStatus.Maintenance;
                unit.Notes = damageReason;
            }

            rental.RentalItems.Add(item);
        }

        rental.Status = RentalStatus.Completed;
        rental.CompletedAt = completedAt;
        rental.UpdatedAt = completedAt;

        var summary =
            _rentalPricingService.CalculateFinancialSummary(
                rental,
                returnDate);

        AddDemoPayment(
            rental,
            _rentalPricingService.RoundMoney(
                summary.TotalCost * paymentFraction),
            paymentMethod,
            completedAt);

        return rental;
    }

    private Rental CreateCancelledRental(
        Customer customer,
        DateOnly startDate,
        DateOnly dueDate,
        DateOnly cancellationDate,
        EquipmentUnit unit,
        RentalCancellationReason reason,
        decimal refundFraction)
    {
        var rental = CreateDemoRental(
            customer,
            cancellationDate.AddDays(-2));

        var item = CreateDemoItem(
            unit,
            startDate,
            dueDate,
            rental.CreatedAt);

        rental.RentalItems.Add(item);

        // Customer initially paid for the reservation.
        var originalCost =
            _rentalPricingService.CalculateBaseCost(
                startDate,
                dueDate,
                item.DailyPrice);

        var payment = AddDemoPayment(
            rental,
            originalCost,
            PaymentMethod.CreditCard,
            rental.CreatedAt);

        var cancelledAt =
            DemoTimestamp(cancellationDate);

        item.Status = RentalItemStatus.Cancelled;
        item.CancelledAt = cancelledAt;
        item.CancellationReason = reason;
        item.CancellationNotes =
            "Customer requested cancellation.";
        item.UpdatedAt = cancelledAt;

        rental.Status = RentalStatus.Cancelled;
        rental.CancelledAt = cancelledAt;
        rental.UpdatedAt = cancelledAt;

        var refundAmount =
            _rentalPricingService.RoundMoney(
                originalCost * refundFraction);

        if (payment != null && refundAmount > 0m)
        {
            payment.Refunds.Add(new RentalRefund
            {
                Amount = refundAmount,
                Method = payment.Method,
                Reason = "Refund for cancelled reservation.",
                RefundedAt = cancelledAt,
                CreatedAt = cancelledAt
            });
        }

        return rental;
    }

    // =========================
    // Payment helpers
    // =========================

    private void AddFractionalPayment(
        Rental rental,
        decimal fraction,
        PaymentMethod method,
        DateTime paidAt)
    {
        if (fraction <= 0m)
        {
            return;
        }

        var scheduledCost = rental.RentalItems.Sum(
            item => _rentalPricingService.CalculateBaseCost(
                item.StartDate,
                item.DueDate,
                item.DailyPrice));

        var amount = _rentalPricingService.RoundMoney(
            scheduledCost * fraction);

        AddDemoPayment(
            rental,
            amount,
            method,
            paidAt);
    }

    private RentalPayment? AddDemoPayment(
        Rental rental,
        decimal amount,
        PaymentMethod method,
        DateTime paidAt)
    {
        if (amount <= 0m)
        {
            return null;
        }

        var payment = new RentalPayment
        {
            Amount = amount,
            Method = method,
            PaidAt = paidAt,
            CreatedAt = paidAt
        };

        rental.Payments.Add(payment);

        return payment;
    }

    // =========================
    // Timestamp helper
    // =========================

    private DateTime DemoTimestamp(DateOnly date)
    {
        var timestamp =
            _businessDateProvider.GetUtcStartOfDay(date)
                .AddHours(10);

        var now = _businessDateProvider.GetUtcNow();

        return timestamp > now
            ? now
            : timestamp;
    }
}
