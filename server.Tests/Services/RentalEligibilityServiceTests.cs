
using server.Data;
using server.Enums;
using server.Models;
using server.Services;
using server.Tests.Helpers;
using Xunit;

namespace server.Tests.Services;

public class RentalEligibilityServiceTests : IDisposable
{
    private readonly AppDbContext _context;
    private readonly RentalEligibilityService _service;

    private static readonly DateOnly Today = new(2026, 12, 29);

    public RentalEligibilityServiceTests()
    {
        _context = TestDbContextFactory.Create();

        _service = new RentalEligibilityService(
            _context,
            new RentalPricingService()
        );
    }

    public void Dispose()
    {
        _context.Dispose();
    }

    // =========================
    // Test helpers
    // =========================

    private Customer CreateCustomer(bool isActive = true)
    {
        var customer = new Customer
        {
            FirstName = "Test",
            LastName = "Customer",
            Email = $"{Guid.NewGuid():N}@example.com",
            IsActive = isActive
        };

        _context.Customers.Add(customer);
        _context.SaveChanges();

        return customer;
    }

    private Rental CreateRental(
        Customer customer,
        RentalStatus status = RentalStatus.Active)
    {
        var rental = new Rental
        {
            CustomerId = customer.Id,
            Customer = customer,
            Status = status
        };

        if (status == RentalStatus.Completed)
        {
            rental.CompletedAt = DateTime.UtcNow;
        }

        _context.Rentals.Add(rental);
        _context.SaveChanges();

        return rental;
    }

    private RentalItem CreateRentalItem(
        Rental rental,
        RentalItemStatus status,
        DateOnly dueDate,
        decimal? finalBaseCost = null,
        decimal? finalLateFee = null,
        decimal damageFee = 0m)
    {
        var equipment = new Equipment
        {
            Name = "Test Kayak",
            DailyPrice = 20m,
            IsActive = true,
            Category = new Category
            {
                Name = $"Test Category {Guid.NewGuid():N}"
            }
        };

        var unit = new EquipmentUnit
        {
            Equipment = equipment,
            AssetTag = $"TEST-{Guid.NewGuid():N}",
            UnitNumber = 1,
            Condition = EquipmentCondition.Good,
            Status = status == RentalItemStatus.Active
                ? EquipmentUnitStatus.Rented
                : EquipmentUnitStatus.Available
        };

        var item = new RentalItem
        {
            RentalId = rental.Id,
            Rental = rental,
            EquipmentUnit = unit,
            Status = status,
            StartDate = dueDate.AddDays(-2),
            DueDate = dueDate,
            DailyPrice = 20m,
            LateFeeMultiplier = 1.50m,
            FinalBaseCost = finalBaseCost,
            FinalLateFee = finalLateFee,
            DamageFee = damageFee
        };

        if (status == RentalItemStatus.Active ||
            status == RentalItemStatus.Returned)
        {
            item.CheckoutDate = item.StartDate;
            item.CheckoutCondition = EquipmentCondition.Good;
        }

        if (status == RentalItemStatus.Returned)
        {
            item.ReturnDate = dueDate;
            item.ReturnCondition = EquipmentCondition.Good;
        }

        _context.RentalItems.Add(item);
        _context.SaveChanges();

        return item;
    }

    private void AddPayment(
        Rental rental,
        decimal amount,
        decimal refundAmount = 0m)
    {
        var payment = new RentalPayment
        {
            RentalId = rental.Id,
            Rental = rental,
            Amount = amount
        };

        if (refundAmount > 0m)
        {
            payment.Refunds.Add(new RentalRefund
            {
                Amount = refundAmount,
                Method = payment.Method,
                Reason = "Test refund"
            });
        }

        _context.RentalPayments.Add(payment);
        _context.SaveChanges();
    }

    private Rental CreateCompletedRental(
        Customer customer,
        decimal baseCost = 100m,
        decimal lateFee = 0m,
        decimal damageFee = 0m,
        decimal payment = 0m,
        decimal refund = 0m)
    {
        var rental = CreateRental(
            customer,
            RentalStatus.Completed
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Returned,
            Today.AddDays(-5),
            baseCost,
            lateFee,
            damageFee
        );

        if (payment > 0m)
        {
            AddPayment(rental, payment, refund);
        }

        return rental;
    }

    // =========================
    // Customer existence
    // =========================

    [Fact]
    public async Task CustomerExistsAsync_ExistingCustomer_ReturnsTrue()
    {
        var customer = CreateCustomer();

        Assert.True(
            await _service.CustomerExistsAsync(customer.Id)
        );
    }

    [Fact]
    public async Task CustomerExistsAsync_MissingCustomer_ReturnsFalse()
    {
        Assert.False(
            await _service.CustomerExistsAsync(999)
        );
    }

    // =========================
    // Customer status
    // =========================

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, false)]
    public async Task ValidateCustomerStatusAsync_ChecksStoredEligibility(
        bool isActive,
        bool expected)
    {
        var customer = CreateCustomer(isActive);

        var result = await _service.ValidateCustomerStatusAsync(
            customer.Id
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(999)]
    public async Task ValidateCustomerStatusAsync_InvalidOrMissingCustomer_Fails(
        int customerId)
    {
        var result = await _service.ValidateCustomerStatusAsync(
            customerId
        );

        Assert.False(result.IsValid);
    }

    // =========================
    // Overdue rental items
    // =========================

    [Theory]
    [InlineData(RentalItemStatus.Active, -1, true)]
    [InlineData(RentalItemStatus.Active, 0, false)]
    [InlineData(RentalItemStatus.Active, 1, false)]
    [InlineData(RentalItemStatus.Reserved, -1, false)]
    [InlineData(RentalItemStatus.Returned, -1, false)]
    [InlineData(RentalItemStatus.Cancelled, -1, false)]
    public async Task HasOverdueItemsAsync_OnlyOverdueBorrowedItemsCount(
        RentalItemStatus status,
        int dueOffset,
        bool expected)
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            status,
            Today.AddDays(dueOffset)
        );

        var result = await _service.HasOverdueItemsAsync(
            customer.Id,
            Today
        );

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task GetOverdueItemCountAsync_CountsOnlyTargetCustomersOverdueItems()
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today.AddDays(-3)
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today.AddDays(-1)
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Reserved,
            Today.AddDays(-2)
        );

        var otherCustomer = CreateCustomer();
        var otherRental = CreateRental(otherCustomer);

        CreateRentalItem(
            otherRental,
            RentalItemStatus.Active,
            Today.AddDays(-1)
        );

        var count = await _service.GetOverdueItemCountAsync(
            customer.Id,
            Today
        );

        Assert.Equal(2, count);
    }

    [Theory]
    [InlineData(false, true)]
    [InlineData(true, false)]
    public async Task ValidateNoOverdueItemsAsync_ReturnsExpectedValidation(
        bool hasOverdue,
        bool expected)
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        if (hasOverdue)
        {
            CreateRentalItem(
                rental,
                RentalItemStatus.Active,
                Today.AddDays(-1)
            );
        }

        var result = await _service.ValidateNoOverdueItemsAsync(
            customer.Id,
            Today
        );

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Active rental restrictions
    // =========================

    [Fact]
    public async Task GetActiveRentalIdAsync_ReturnsExistingActiveRental()
    {
        var customer = CreateCustomer();

        CreateRental(customer, RentalStatus.Completed);

        var activeRental = CreateRental(customer);

        var result = await _service.GetActiveRentalIdAsync(
            customer.Id
        );

        Assert.Equal<int?>(activeRental.Id, result);

        Assert.True(
            await _service.HasActiveRentalAsync(customer.Id)
        );
    }

    [Fact]
    public async Task GetActiveRentalIdAsync_CompletedRentalsAreIgnored()
    {
        var customer = CreateCustomer();

        CreateRental(customer, RentalStatus.Completed);

        var result = await _service.GetActiveRentalIdAsync(
            customer.Id
        );

        Assert.Null(result);

        Assert.False(
            await _service.HasActiveRentalAsync(customer.Id)
        );
    }

    [Theory]
    [InlineData(false, true)]
    [InlineData(true, false)]
    public async Task ValidateNoActiveRentalAsync_EnforcesOneActiveRentalRule(
        bool hasActiveRental,
        bool expected)
    {
        var customer = CreateCustomer();

        if (hasActiveRental)
        {
            CreateRental(customer);
        }

        var result = await _service.ValidateNoActiveRentalAsync(
            customer.Id
        );

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Completed rental debt
    // =========================

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_NoRentals_ReturnsZero()
    {
        var customer = CreateCustomer();

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(0m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_IncludesAllFinalCharges()
    {
        var customer = CreateCustomer();

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            lateFee: 20m,
            damageFee: 30m,
            payment: 80m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(70m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_RefundsReduceNetPayments()
    {
        var customer = CreateCustomer();

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: 100m,
            refund: 30m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(30m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_SumsMultipleDebts()
    {
        var customer = CreateCustomer();

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: 60m
        );

        CreateCompletedRental(
            customer,
            baseCost: 80m,
            payment: 50m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(70m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_OverpaymentDoesNotOffsetOtherDebt()
    {
        var customer = CreateCustomer();

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: 150m
        );

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: 40m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(60m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_ActiveRentalDebtIsIgnored()
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            RentalItemStatus.Returned,
            Today.AddDays(-1),
            finalBaseCost: 100m,
            finalLateFee: 20m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(0m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_OtherCustomerDebtIsIgnored()
    {
        var customer = CreateCustomer();
        var otherCustomer = CreateCustomer();

        CreateCompletedRental(
            otherCustomer,
            baseCost: 100m
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(0m, balance);
    }

    [Fact]
    public async Task GetOutstandingCompletedRentalBalanceAsync_CancelledItemsAreIgnored()
    {
        var customer = CreateCustomer();
        var rental = CreateRental(
            customer,
            RentalStatus.Completed
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Cancelled,
            Today.AddDays(-1)
        );

        var balance =
            await _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            );

        Assert.Equal(0m, balance);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task GetOutstandingCompletedRentalBalanceAsync_MissingFinalCosts_Throws(
        bool missingBaseCost)
    {
        var customer = CreateCustomer();

        var rental = CreateRental(
            customer,
            RentalStatus.Completed
        );

        CreateRentalItem(
            rental,
            RentalItemStatus.Returned,
            Today.AddDays(-1),
            finalBaseCost: missingBaseCost ? null : 100m,
            finalLateFee: missingBaseCost ? 20m : null
        );

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => _service.GetOutstandingCompletedRentalBalanceAsync(
                customer.Id
            )
        );
    }

    [Theory]
    [InlineData(0, true)]
    [InlineData(50, true)]
    [InlineData(100, false)]
    [InlineData(150, false)]
    public async Task ValidateNoCompletedRentalDebtAsync_ChecksOutstandingBalance(
        int payment,
        bool hasDebt)
    {
        var customer = CreateCustomer();

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: payment
        );

        var result =
            await _service.ValidateNoCompletedRentalDebtAsync(
                customer.Id
            );

        Assert.Equal(!hasDebt, result.IsValid);

        Assert.Equal(
            hasDebt,
            await _service.HasOutstandingCompletedRentalBalanceAsync(
                customer.Id
            )
        );
    }

    // =========================
    // Complete eligibility
    // =========================

    [Fact]
    public async Task GetEligibilityAsync_MissingCustomer_ReturnsNull()
    {
        var result = await _service.GetEligibilityAsync(
            999,
            Today
        );

        Assert.Null(result);
    }

    [Fact]
    public async Task GetEligibilityAsync_EligibleCustomerWithoutRental()
    {
        var customer = CreateCustomer();

        var result = await _service.GetEligibilityAsync(
            customer.Id,
            Today
        );

        Assert.NotNull(result);

        Assert.Equal(customer.Id, result.CustomerId);
        Assert.True(result.IsCustomerActive);

        Assert.False(result.HasActiveRental);
        Assert.Null(result.ActiveRentalId);

        Assert.False(result.HasOverdueItems);
        Assert.False(result.HasOutstandingCompletedRentalBalance);
        Assert.Equal(0m, result.OutstandingCompletedRentalBalance);

        Assert.True(result.CanCreateRental);
        Assert.False(result.CanAddItems);
        Assert.False(result.CanCheckout);
        Assert.False(result.CanReschedule);
        Assert.False(result.CanReplace);
        Assert.False(result.CanExtend);
        Assert.False(result.CanExtendOverdue);

        Assert.Empty(result.RestrictionReasons);
    }

    [Fact]
    public async Task GetEligibilityAsync_EligibleCustomerWithActiveRental()
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        var result = await _service.GetEligibilityAsync(
            customer.Id,
            Today
        );

        Assert.NotNull(result);

        Assert.True(result.HasActiveRental);
        Assert.Equal<int?>(rental.Id, result.ActiveRentalId);

        Assert.False(result.CanCreateRental);
        Assert.True(result.CanAddItems);
        Assert.True(result.CanCheckout);
        Assert.True(result.CanReschedule);
        Assert.True(result.CanReplace);
        Assert.True(result.CanExtend);
        Assert.False(result.CanExtendOverdue);
    }

    [Fact]
    public async Task GetEligibilityAsync_OverdueCustomer_HasLimitedPermissions()
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today.AddDays(-1)
        );

        var result = await _service.GetEligibilityAsync(
            customer.Id,
            Today
        );

        Assert.NotNull(result);

        Assert.True(result.HasOverdueItems);
        Assert.True(result.HasActiveRental);

        Assert.False(result.CanCreateRental);
        Assert.False(result.CanAddItems);
        Assert.False(result.CanCheckout);
        Assert.False(result.CanExtend);

        Assert.True(result.CanReschedule);
        Assert.True(result.CanReplace);
        Assert.True(result.CanExtendOverdue);
    }

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, true)]
    [InlineData(false, true)]
    public async Task GetEligibilityAsync_RestrictedOrIndebtedCustomer_CannotModifyRentals(
        bool isActive,
        bool hasDebt)
    {
        var customer = CreateCustomer(isActive);

        CreateRental(customer);

        if (hasDebt)
        {
            CreateCompletedRental(
                customer,
                baseCost: 100m,
                payment: 40m
            );
        }

        var result = await _service.GetEligibilityAsync(
            customer.Id,
            Today
        );

        Assert.NotNull(result);

        Assert.Equal(isActive, result.IsCustomerActive);

        Assert.Equal(
            hasDebt,
            result.HasOutstandingCompletedRentalBalance
        );

        Assert.Equal(
            hasDebt ? 60m : 0m,
            result.OutstandingCompletedRentalBalance
        );

        Assert.False(result.CanCreateRental);
        Assert.False(result.CanAddItems);
        Assert.False(result.CanCheckout);
        Assert.False(result.CanReschedule);
        Assert.False(result.CanReplace);
        Assert.False(result.CanExtend);
        Assert.False(result.CanExtendOverdue);
    }

    // =========================
    // Operation validation
    // =========================

    [Theory]
    [InlineData(RentalOperation.CreateRental, true)]
    [InlineData(RentalOperation.AddItems, false)]
    [InlineData(RentalOperation.Checkout, false)]
    [InlineData(RentalOperation.Reschedule, false)]
    [InlineData(RentalOperation.Replace, false)]
    [InlineData(RentalOperation.Extend, false)]
    [InlineData(RentalOperation.ExtendOverdue, false)]
    public async Task ValidateOperationAsync_WithoutActiveRental(
        RentalOperation operation,
        bool expected)
    {
        var customer = CreateCustomer();

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            operation,
            Today
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(RentalOperation.CreateRental, false)]
    [InlineData(RentalOperation.AddItems, true)]
    [InlineData(RentalOperation.Checkout, true)]
    [InlineData(RentalOperation.Reschedule, true)]
    [InlineData(RentalOperation.Replace, true)]
    [InlineData(RentalOperation.Extend, true)]
    [InlineData(RentalOperation.ExtendOverdue, false)]
    public async Task ValidateOperationAsync_WithActiveRental(
        RentalOperation operation,
        bool expected)
    {
        var customer = CreateCustomer();

        CreateRental(customer);

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            operation,
            Today
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(RentalOperation.CreateRental, false)]
    [InlineData(RentalOperation.AddItems, false)]
    [InlineData(RentalOperation.Checkout, false)]
    [InlineData(RentalOperation.Reschedule, true)]
    [InlineData(RentalOperation.Replace, true)]
    [InlineData(RentalOperation.Extend, false)]
    [InlineData(RentalOperation.ExtendOverdue, true)]
    public async Task ValidateOperationAsync_WithOverdueItems(
        RentalOperation operation,
        bool expected)
    {
        var customer = CreateCustomer();
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today.AddDays(-1)
        );

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            operation,
            Today
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(RentalOperation.CreateRental)]
    [InlineData(RentalOperation.AddItems)]
    [InlineData(RentalOperation.Checkout)]
    [InlineData(RentalOperation.Reschedule)]
    [InlineData(RentalOperation.Replace)]
    [InlineData(RentalOperation.Extend)]
    [InlineData(RentalOperation.ExtendOverdue)]
    public async Task ValidateOperationAsync_ManualRestrictionBlocksAllOperations(
        RentalOperation operation)
    {
        var customer = CreateCustomer(isActive: false);

        CreateRental(customer);

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            operation,
            Today
        );

        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData(RentalOperation.CreateRental)]
    [InlineData(RentalOperation.AddItems)]
    [InlineData(RentalOperation.Checkout)]
    [InlineData(RentalOperation.Reschedule)]
    [InlineData(RentalOperation.Replace)]
    [InlineData(RentalOperation.Extend)]
    [InlineData(RentalOperation.ExtendOverdue)]
    public async Task ValidateOperationAsync_CompletedDebtBlocksAllOperations(
        RentalOperation operation)
    {
        var customer = CreateCustomer();

        CreateRental(customer);

        CreateCompletedRental(
            customer,
            baseCost: 100m,
            payment: 50m
        );

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            operation,
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateOperationAsync_ManualRestrictionTakesPriority()
    {
        var customer = CreateCustomer(isActive: false);
        var rental = CreateRental(customer);

        CreateRentalItem(
            rental,
            RentalItemStatus.Active,
            Today.AddDays(-1)
        );

        CreateCompletedRental(
            customer,
            baseCost: 100m
        );

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            RentalOperation.AddItems,
            Today
        );

        Assert.False(result.IsValid);

        Assert.Equal(
            "This customer is restricted from borrowing equipment.",
            result.Message
        );
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(999)]
    public async Task ValidateOperationAsync_InvalidOrMissingCustomer_Fails(
        int customerId)
    {
        var result = await _service.ValidateOperationAsync(
            customerId,
            RentalOperation.CreateRental,
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateOperationAsync_InvalidOperation_Fails()
    {
        var customer = CreateCustomer();

        var result = await _service.ValidateOperationAsync(
            customer.Id,
            (RentalOperation)999,
            Today
        );

        Assert.False(result.IsValid);
    }
}
