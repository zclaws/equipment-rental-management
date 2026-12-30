
using server.Enums;
using server.Models;
using server.Services;
using Xunit;

namespace server.Tests.Services;

public class RentalItemCostTests
{
    private readonly RentalPricingService _service = new();

    private static readonly DateOnly StartDate = new(2026, 12, 20);
    private static readonly DateOnly DueDate = new(2026, 12, 22);

    // =========================
    // Test helper
    // =========================

    private static RentalItem CreateItem(
        RentalItemStatus status = RentalItemStatus.Active)
    {
        return new RentalItem
        {
            Id = 1,
            Status = status,
            StartDate = StartDate,
            DueDate = DueDate,
            CheckoutDate = status == RentalItemStatus.Active ||
                           status == RentalItemStatus.Returned
                ? StartDate
                : null,
            DailyPrice = 20m,
            LateFeeMultiplier = 1.50m
        };
    }

    // =========================
    // Reserved items
    // =========================

    [Fact]
    public void CalculateItemCost_ReservedItem_ReturnsEstimatedBaseCost()
    {
        var item = CreateItem(RentalItemStatus.Reserved);

        var result = _service.CalculateItemCost(item, StartDate);

        Assert.Equal(item.Id, result.RentalItemId);
        Assert.Equal(3, result.ScheduledDays);
        Assert.Equal(60m, result.BaseCost);
        Assert.Equal(0m, result.TotalLateFee);
        Assert.Equal(0m, result.DamageFee);
        Assert.Equal(60m, result.TotalCost);
        Assert.False(result.IsFinalized);
    }

    [Fact]
    public void CalculateItemCost_ExpiredReservation_HasNoLateFee()
    {
        var item = CreateItem(RentalItemStatus.Reserved);

        var result = _service.CalculateItemCost(
            item,
            DueDate.AddDays(5)
        );

        Assert.Equal(0, result.CurrentOverdueDays);
        Assert.Equal(0m, result.TotalLateFee);
        Assert.Equal(60m, result.TotalCost);
        Assert.False(result.IsFinalized);
    }

    // =========================
    // Active items
    // =========================

    [Fact]
    public void CalculateItemCost_ActiveItemBeforeDueDate_HasNoLateFee()
    {
        var item = CreateItem();

        var result = _service.CalculateItemCost(
            item,
            DueDate.AddDays(-1)
        );

        Assert.Equal(0, result.CurrentOverdueDays);
        Assert.Equal(60m, result.BaseCost);
        Assert.Equal(0m, result.CurrentLateFee);
        Assert.Equal(60m, result.TotalCost);
        Assert.False(result.IsFinalized);
    }

    [Fact]
    public void CalculateItemCost_ActiveItemOnDueDate_HasNoLateFee()
    {
        var item = CreateItem();

        var result = _service.CalculateItemCost(item, DueDate);

        Assert.Equal(0, result.CurrentOverdueDays);
        Assert.Equal(0m, result.TotalLateFee);
        Assert.Equal(60m, result.TotalCost);
    }

    [Fact]
    public void CalculateItemCost_OverdueItem_IncludesLateFee()
    {
        var item = CreateItem();

        var result = _service.CalculateItemCost(
            item,
            DueDate.AddDays(2)
        );

        Assert.Equal(2, result.CurrentOverdueDays);
        Assert.Equal(60m, result.BaseCost);
        Assert.Equal(60m, result.CurrentLateFee);
        Assert.Equal(60m, result.TotalLateFee);
        Assert.Equal(120m, result.TotalCost);
        Assert.False(result.IsFinalized);
    }

    // =========================
    // Extension history
    // =========================

    [Fact]
    public void CalculateTotalHistoricalOverdueDays_MultipleExtensions_ReturnsSum()
    {
        var item = CreateItem();

        item.Extensions.Add(new RentalItemExtension
        {
            OverdueDaysBeforeExtension = 2
        });

        item.Extensions.Add(new RentalItemExtension
        {
            OverdueDaysBeforeExtension = 3
        });

        var result = _service.CalculateTotalHistoricalOverdueDays(item);

        Assert.Equal(5, result);
    }

    [Fact]
    public void CalculateTotalExtensionLateSurcharge_MultipleExtensions_ReturnsSum()
    {
        var item = CreateItem();

        item.Extensions.Add(new RentalItemExtension
        {
            LateSurcharge = 20m
        });

        item.Extensions.Add(new RentalItemExtension
        {
            LateSurcharge = 30m
        });

        var result = _service.CalculateTotalExtensionLateSurcharge(item);

        Assert.Equal(50m, result);
    }

    [Fact]
    public void CalculateItemCost_ExtendedItem_IncludesHistoricalAndCurrentLateFees()
    {
        var item = CreateItem();

        item.DueDate = DueDate.AddDays(5);

        item.Extensions.Add(new RentalItemExtension
        {
            PreviousDueDate = DueDate,
            NewDueDate = item.DueDate,
            ExtensionDate = DueDate.AddDays(3),
            OverdueDaysBeforeExtension = 2,
            LateSurcharge = 20m
        });

        var result = _service.CalculateItemCost(
            item,
            item.DueDate.AddDays(2)
        );

        Assert.Equal(8, result.ScheduledDays);
        Assert.Equal(160m, result.BaseCost);

        Assert.Equal(2, result.HistoricalOverdueDays);
        Assert.Equal(20m, result.ExtensionLateSurcharge);

        Assert.Equal(2, result.CurrentOverdueDays);
        Assert.Equal(60m, result.CurrentLateFee);

        Assert.Equal(80m, result.TotalLateFee);
        Assert.Equal(240m, result.TotalCost);
        Assert.False(result.IsFinalized);
    }

    // =========================
    // Cancelled items
    // =========================

    [Fact]
    public void CalculateItemCost_CancelledItem_HasNoCharges()
    {
        var item = CreateItem(RentalItemStatus.Cancelled);

        var result = _service.CalculateItemCost(
            item,
            DueDate.AddDays(5)
        );

        Assert.Equal(3, result.ScheduledDays);
        Assert.Equal(0, result.CurrentOverdueDays);
        Assert.Equal(0, result.HistoricalOverdueDays);
        Assert.Equal(0m, result.BaseCost);
        Assert.Equal(0m, result.ExtensionLateSurcharge);
        Assert.Equal(0m, result.CurrentLateFee);
        Assert.Equal(0m, result.TotalLateFee);
        Assert.Equal(0m, result.DamageFee);
        Assert.Equal(0m, result.TotalCost);
        Assert.True(result.IsFinalized);
    }

    // =========================
    // Returned items
    // =========================

    [Fact]
    public void CalculateItemCost_ReturnedItem_UsesFinalizedCosts()
    {
        var item = CreateItem(RentalItemStatus.Returned);

        item.ReturnDate = DueDate.AddDays(1);
        item.FinalBaseCost = 60m;
        item.FinalLateFee = 30m;
        item.DamageFee = 15m;

        var result = _service.CalculateItemCost(
            item,
            DueDate.AddDays(30)
        );

        Assert.Equal(1, result.CurrentOverdueDays);
        Assert.Equal(60m, result.BaseCost);
        Assert.Equal(30m, result.TotalLateFee);
        Assert.Equal(15m, result.DamageFee);
        Assert.Equal(105m, result.TotalCost);
        Assert.True(result.IsFinalized);
    }

    [Fact]
    public void CalculateItemCost_ReturnedItemWithoutFinalizedCosts_Throws()
    {
        var item = CreateItem(RentalItemStatus.Returned);

        item.ReturnDate = DueDate;

        Assert.Throws<InvalidOperationException>(() =>
            _service.CalculateItemCost(item, DueDate)
        );
    }

    [Fact]
    public void CalculateItemCost_ReturnedItemWithoutReturnDate_Throws()
    {
        var item = CreateItem(RentalItemStatus.Returned);

        item.FinalBaseCost = 60m;
        item.FinalLateFee = 0m;

        Assert.Throws<InvalidOperationException>(() =>
            _service.CalculateItemCost(item, DueDate)
        );
    }

    [Fact]
    public void CalculateItemCost_HistoricalSurchargeExceedsFinalLateFee_Throws()
    {
        var item = CreateItem(RentalItemStatus.Returned);

        item.ReturnDate = DueDate;
        item.FinalBaseCost = 60m;
        item.FinalLateFee = 10m;

        item.Extensions.Add(new RentalItemExtension
        {
            LateSurcharge = 20m
        });

        Assert.Throws<InvalidOperationException>(() =>
            _service.CalculateItemCost(item, DueDate)
        );
    }

    // =========================
    // Damage fee validation
    // =========================

    [Theory]
    [InlineData("0", null, true)]
    [InlineData("25.00", "Damaged equipment", true)]
    [InlineData("-10.00", "Damage", false)]
    [InlineData("10.123", "Damage", false)]
    [InlineData("25.00", null, false)]
    [InlineData("25.00", "", false)]
    [InlineData("25.00", "   ", false)]
    [InlineData("10000000000000000.00", "Damage", false)]
    public void ValidateDamageFee_ReturnsExpectedValidation(
        string amount,
        string? reason,
        bool expected)
    {
        var result = _service.ValidateDamageFee(
            decimal.Parse(amount),
            reason
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(1000, true)]
    [InlineData(1001, false)]
    public void ValidateDamageFee_ValidatesReasonLength(
        int length,
        bool expected)
    {
        var reason = new string('a', length);

        var result = _service.ValidateDamageFee(25m, reason);

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Cost finalization
    // =========================

    [Fact]
    public void FinalizeItemCost_OnTimeReturn_StoresFinalizedCosts()
    {
        var item = CreateItem();

        var result = _service.FinalizeItemCost(
            item,
            DueDate,
            0m,
            null
        );

        Assert.Equal(60m, item.FinalBaseCost);
        Assert.Equal(0m, item.FinalLateFee);
        Assert.Equal(0m, item.DamageFee);
        Assert.Null(item.DamageFeeReason);

        Assert.Equal(60m, result.TotalCost);
        Assert.True(result.IsFinalized);
    }

    [Fact]
    public void FinalizeItemCost_EarlyReturn_RetainsScheduledBaseCost()
    {
        var item = CreateItem();

        var result = _service.FinalizeItemCost(
            item,
            StartDate.AddDays(1),
            0m,
            null
        );

        Assert.Equal(60m, item.FinalBaseCost);
        Assert.Equal(0m, item.FinalLateFee);
        Assert.Equal(60m, result.TotalCost);
        Assert.True(result.IsFinalized);
    }

    [Fact]
    public void FinalizeItemCost_OverdueReturnWithDamage_StoresAllCharges()
    {
        var item = CreateItem();

        var result = _service.FinalizeItemCost(
            item,
            DueDate.AddDays(2),
            25m,
            "  Damaged equipment  "
        );

        Assert.Equal(60m, item.FinalBaseCost);
        Assert.Equal(60m, item.FinalLateFee);
        Assert.Equal(25m, item.DamageFee);
        Assert.Equal("Damaged equipment", item.DamageFeeReason);

        Assert.Equal(145m, result.TotalCost);
        Assert.True(result.IsFinalized);
    }

    [Theory]
    [InlineData(RentalItemStatus.Reserved)]
    [InlineData(RentalItemStatus.Returned)]
    [InlineData(RentalItemStatus.Cancelled)]
    public void FinalizeItemCost_NonActiveItem_Throws(
        RentalItemStatus status)
    {
        var item = CreateItem(status);

        Assert.Throws<InvalidOperationException>(() =>
            _service.FinalizeItemCost(item, DueDate, 0m, null)
        );
    }

    [Fact]
    public void FinalizeItemCost_MissingCheckoutDate_Throws()
    {
        var item = CreateItem();

        item.CheckoutDate = null;

        Assert.Throws<InvalidOperationException>(() =>
            _service.FinalizeItemCost(item, DueDate, 0m, null)
        );
    }

    [Fact]
    public void FinalizeItemCost_ReturnBeforeCheckout_Throws()
    {
        var item = CreateItem();

        Assert.Throws<ArgumentException>(() =>
            _service.FinalizeItemCost(
                item,
                StartDate.AddDays(-1),
                0m,
                null
            )
        );
    }

    [Fact]
    public void FinalizeItemCost_AlreadyFinalizedItem_Throws()
    {
        var item = CreateItem();

        _service.FinalizeItemCost(item, DueDate, 0m, null);

        Assert.Throws<InvalidOperationException>(() =>
            _service.FinalizeItemCost(item, DueDate, 0m, null)
        );
    }

    [Fact]
    public void FinalizeItemCost_InvalidDamageFee_DoesNotModifyItem()
    {
        var item = CreateItem();

        Assert.Throws<ArgumentException>(() =>
            _service.FinalizeItemCost(item, DueDate, 25m, null)
        );

        Assert.Null(item.FinalBaseCost);
        Assert.Null(item.FinalLateFee);
        Assert.Equal(0m, item.DamageFee);
        Assert.Null(item.DamageFeeReason);
    }
}
