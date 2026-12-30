
using server.Services;
using Xunit;

namespace server.Tests.Services;

public class RentalPricingServiceTests
{
    private readonly RentalPricingService _service = new();

    // =========================
    // Money rounding
    // =========================

    [Theory]
    [InlineData("10.124", "10.12")]
    [InlineData("10.125", "10.13")]
    [InlineData("-10.125", "-10.13")]
    [InlineData("0", "0")]
    public void RoundMoney_ReturnsExpectedAmount(
        string amount,
        string expected)
    {
        var result = _service.RoundMoney(decimal.Parse(amount));

        Assert.Equal(decimal.Parse(expected), result);
    }

    // =========================
    // Money precision
    // =========================

    [Theory]
    [InlineData("10.12", true)]
    [InlineData("10.123", false)]
    [InlineData("10.1200", true)]
    [InlineData("0", true)]
    public void HasValidMoneyPrecision_ReturnsExpectedResult(
        string amount,
        bool expected)
    {
        var result = _service.HasValidMoneyPrecision(
            decimal.Parse(amount)
        );

        Assert.Equal(expected, result);
    }

    // =========================
    // Scheduled rental duration
    // =========================

    [Theory]
    [InlineData("2026-12-29", "2026-12-29", 1)]
    [InlineData("2026-12-29", "2026-12-31", 3)]
    [InlineData("2026-12-30", "2027-01-02", 4)]
    [InlineData("2028-02-28", "2028-03-01", 3)]
    public void CalculateScheduledDays_ReturnsInclusiveDuration(
        string startDate,
        string dueDate,
        int expected)
    {
        var result = _service.CalculateScheduledDays(
            DateOnly.Parse(startDate),
            DateOnly.Parse(dueDate)
        );

        Assert.Equal(expected, result);
    }

    [Fact]
    public void CalculateScheduledDays_DueDateBeforeStart_Throws()
    {
        var startDate = new DateOnly(2026, 12, 29);
        var dueDate = new DateOnly(2026, 12, 28);

        Assert.Throws<ArgumentException>(() =>
            _service.CalculateScheduledDays(startDate, dueDate)
        );
    }

    // =========================
    // Base rental cost
    // =========================

    [Theory]
    [InlineData(1, "25.00", "25.00")]
    [InlineData(3, "25.00", "75.00")]
    [InlineData(4, "12.99", "51.96")]
    [InlineData(3, "0.00", "0.00")]
    public void CalculateBaseCost_ReturnsExpectedCost(
        int days,
        string dailyPrice,
        string expected)
    {
        var startDate = new DateOnly(2026, 12, 29);
        var dueDate = startDate.AddDays(days - 1);

        var result = _service.CalculateBaseCost(
            startDate,
            dueDate,
            decimal.Parse(dailyPrice)
        );

        Assert.Equal(decimal.Parse(expected), result);
    }

    [Fact]
    public void CalculateBaseCost_NegativeDailyPrice_Throws()
    {
        var date = new DateOnly(2026, 12, 29);

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateBaseCost(date, date, -10m)
        );
    }

    [Fact]
    public void CalculateBaseCost_InvalidMoneyPrecision_Throws()
    {
        var date = new DateOnly(2026, 12, 29);

        Assert.Throws<ArgumentException>(() =>
            _service.CalculateBaseCost(date, date, 12.999m)
        );
    }

    // =========================
    // Overdue days
    // =========================

    [Theory]
    [InlineData("2026-12-28", 0)]
    [InlineData("2026-12-29", 0)]
    [InlineData("2026-12-30", 1)]
    [InlineData("2027-01-02", 4)]
    public void CalculateOverdueDays_ReturnsExpectedDays(
        string effectiveDate,
        int expected)
    {
        var dueDate = new DateOnly(2026, 12, 29);

        var result = _service.CalculateOverdueDays(
            dueDate,
            DateOnly.Parse(effectiveDate)
        );

        Assert.Equal(expected, result);
    }

    // =========================
    // Current late fees
    // =========================

    [Theory]
    [InlineData(0, "20.00", "1.50", "0.00")]
    [InlineData(1, "20.00", "1.50", "30.00")]
    [InlineData(3, "20.00", "1.50", "90.00")]
    [InlineData(2, "20.00", "1.00", "40.00")]
    [InlineData(1, "10.01", "1.50", "15.02")]
    public void CalculateCurrentLateFee_ReturnsExpectedFee(
        int overdueDays,
        string dailyPrice,
        string multiplier,
        string expected)
    {
        var result = _service.CalculateCurrentLateFee(
            overdueDays,
            decimal.Parse(dailyPrice),
            decimal.Parse(multiplier)
        );

        Assert.Equal(decimal.Parse(expected), result);
    }

    [Fact]
    public void CalculateCurrentLateFee_NegativeOverdueDays_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateCurrentLateFee(-1, 20m, 1.5m)
        );
    }

    [Fact]
    public void CalculateCurrentLateFee_InvalidMultiplier_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateCurrentLateFee(2, 20m, 0.5m)
        );
    }

    [Fact]
    public void CalculateCurrentLateFee_InvalidMultiplierPrecision_Throws()
    {
        Assert.Throws<ArgumentException>(() =>
            _service.CalculateCurrentLateFee(2, 20m, 1.555m)
        );
    }

    // =========================
    // Historical overdue days
    // =========================

    [Theory]
    [InlineData("2026-12-28", 0)]
    [InlineData("2026-12-29", 0)]
    [InlineData("2026-12-30", 0)]
    [InlineData("2026-12-31", 1)]
    [InlineData("2027-01-02", 3)]
    public void CalculateHistoricalOverdueDays_ExcludesExtensionDate(
        string extensionDate,
        int expected)
    {
        var previousDueDate = new DateOnly(2026, 12, 29);

        var result = _service.CalculateHistoricalOverdueDays(
            previousDueDate,
            DateOnly.Parse(extensionDate)
        );

        Assert.Equal(expected, result);
    }

    // =========================
    // Extension late surcharges
    // =========================

    [Theory]
    [InlineData(0, "20.00", "1.50", "0.00")]
    [InlineData(2, "20.00", "1.50", "20.00")]
    [InlineData(3, "20.00", "2.00", "60.00")]
    [InlineData(3, "20.00", "1.00", "0.00")]
    [InlineData(1, "10.01", "1.50", "5.01")]
    public void CalculateExtensionLateSurcharge_ReturnsExpectedFee(
        int historicalOverdueDays,
        string dailyPrice,
        string multiplier,
        string expected)
    {
        var result = _service.CalculateExtensionLateSurcharge(
            historicalOverdueDays,
            decimal.Parse(dailyPrice),
            decimal.Parse(multiplier)
        );

        Assert.Equal(decimal.Parse(expected), result);
    }

    [Fact]
    public void CalculateExtensionLateSurcharge_NegativeOverdueDays_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateExtensionLateSurcharge(-1, 20m, 1.5m)
        );
    }
}
