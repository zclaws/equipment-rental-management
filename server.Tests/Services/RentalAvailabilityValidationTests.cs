
using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Enums;
using server.Services;
using Xunit;

namespace server.Tests.Services;

public class RentalAvailabilityValidationTests : IDisposable
{
    private readonly AppDbContext _context;
    private readonly RentalAvailabilityService _service;

    private static readonly DateOnly Today = new(2026, 12, 29);

    public RentalAvailabilityValidationTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        _context = new AppDbContext(options);
        _service = new RentalAvailabilityService(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
    }

    // =========================
    // Reservation dates
    // =========================

    [Theory]
    [InlineData(0, 0, true)]
    [InlineData(0, 3, true)]
    [InlineData(2, 5, true)]
    [InlineData(-1, 3, false)]
    [InlineData(3, 1, false)]
    public void ValidateReservationDates_ReturnsExpectedValidation(
        int startOffset,
        int dueOffset,
        bool expected)
    {
        var result = _service.ValidateReservationDates(
            Today.AddDays(startOffset),
            Today.AddDays(dueOffset),
            Today
        );

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Rentable conditions
    // =========================

    [Theory]
    [InlineData(EquipmentCondition.Excellent, true)]
    [InlineData(EquipmentCondition.Good, true)]
    [InlineData(EquipmentCondition.Fair, true)]
    [InlineData(EquipmentCondition.Poor, false)]
    [InlineData(EquipmentCondition.Damaged, false)]
    [InlineData((EquipmentCondition)999, false)]
    public void IsRentableCondition_ReturnsExpectedResult(
        EquipmentCondition condition,
        bool expected)
    {
        var result = _service.IsRentableCondition(condition);

        Assert.Equal(expected, result);
    }

    // =========================
    // Checkout dates
    // =========================

    [Theory]
    [InlineData(-1, false)]
    [InlineData(0, true)]
    [InlineData(1, true)]
    [InlineData(3, true)]
    [InlineData(4, false)]
    public void ValidateCheckoutDate_EnforcesReservationPeriod(
        int checkoutOffset,
        bool expected)
    {
        var result = _service.ValidateCheckoutDate(
            Today,
            Today.AddDays(3),
            Today.AddDays(checkoutOffset)
        );

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Checkout inspection
    // =========================

    [Theory]
    [InlineData(EquipmentCondition.Excellent, true, true)]
    [InlineData(EquipmentCondition.Good, true, true)]
    [InlineData(EquipmentCondition.Fair, true, true)]
    [InlineData(EquipmentCondition.Poor, true, false)]
    [InlineData(EquipmentCondition.Damaged, true, false)]
    [InlineData(EquipmentCondition.Good, false, false)]
    [InlineData(null, true, false)]
    [InlineData((EquipmentCondition)999, true, false)]
    public void ValidateCheckoutInspection_ValidatesConditionAndConfirmation(
        EquipmentCondition? condition,
        bool confirmed,
        bool expected)
    {
        var result = _service.ValidateCheckoutInspection(
            condition,
            confirmed,
            null
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(1000, true)]
    [InlineData(1001, false)]
    public void ValidateCheckoutInspection_ValidatesNotesLength(
        int length,
        bool expected)
    {
        var result = _service.ValidateCheckoutInspection(
            EquipmentCondition.Good,
            true,
            new string('a', length)
        );

        Assert.Equal(expected, result.IsValid);
    }

    // =========================
    // Condition deterioration
    // =========================

    [Theory]
    [InlineData(
        EquipmentCondition.Excellent,
        EquipmentCondition.Good,
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Fair,
        true)]
    [InlineData(
        EquipmentCondition.Fair,
        EquipmentCondition.Poor,
        true)]
    [InlineData(
        EquipmentCondition.Poor,
        EquipmentCondition.Damaged,
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Good,
        false)]
    [InlineData(
        EquipmentCondition.Fair,
        EquipmentCondition.Good,
        false)]
    public void HasConditionDeteriorated_ComparesConditionRanks(
        EquipmentCondition checkoutCondition,
        EquipmentCondition returnCondition,
        bool expected)
    {
        var result = _service.HasConditionDeteriorated(
            checkoutCondition,
            returnCondition
        );

        Assert.Equal(expected, result);
    }

    [Fact]
    public void HasConditionDeteriorated_InvalidCondition_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.HasConditionDeteriorated(
                EquipmentCondition.Good,
                (EquipmentCondition)999
            )
        );
    }

    // =========================
    // Maintenance requirements
    // =========================

    [Theory]
    [InlineData(EquipmentCondition.Excellent, false, false)]
    [InlineData(EquipmentCondition.Good, false, false)]
    [InlineData(EquipmentCondition.Fair, false, false)]
    [InlineData(EquipmentCondition.Poor, false, true)]
    [InlineData(EquipmentCondition.Damaged, false, true)]
    [InlineData(EquipmentCondition.Good, true, true)]
    public void RequiresMaintenanceOnReturn_ReturnsExpectedResult(
        EquipmentCondition condition,
        bool maintenanceRequested,
        bool expected)
    {
        var result = _service.RequiresMaintenanceOnReturn(
            condition,
            maintenanceRequested
        );

        Assert.Equal(expected, result);
    }

    [Fact]
    public void RequiresMaintenanceOnReturn_InvalidCondition_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.RequiresMaintenanceOnReturn(
                (EquipmentCondition)999,
                false
            )
        );
    }

    // =========================
    // Return inspection
    // =========================

    [Theory]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Good,
        false,
        null,
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Fair,
        false,
        null,
        false)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Fair,
        false,
        "Minor scratches",
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Poor,
        false,
        null,
        false)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Damaged,
        false,
        "Broken equipment",
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Good,
        true,
        null,
        false)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Good,
        true,
        "Requires servicing",
        true)]
    [InlineData(
        EquipmentCondition.Good,
        EquipmentCondition.Fair,
        false,
        "   ",
        false)]
    [InlineData(
        null,
        EquipmentCondition.Good,
        false,
        null,
        false)]
    [InlineData(
        EquipmentCondition.Good,
        null,
        false,
        null,
        false)]
    [InlineData(
        (EquipmentCondition)999,
        EquipmentCondition.Good,
        false,
        null,
        false)]
    [InlineData(
        EquipmentCondition.Good,
        (EquipmentCondition)999,
        false,
        null,
        false)]
    public void ValidateReturnInspection_ReturnsExpectedValidation(
        EquipmentCondition? checkoutCondition,
        EquipmentCondition? returnCondition,
        bool maintenanceRequested,
        string? notes,
        bool expected)
    {
        var result = _service.ValidateReturnInspection(
            checkoutCondition,
            returnCondition,
            maintenanceRequested,
            notes
        );

        Assert.Equal(expected, result.IsValid);
    }

    [Theory]
    [InlineData(1000, true)]
    [InlineData(1001, false)]
    public void ValidateReturnInspection_ValidatesNotesLength(
        int length,
        bool expected)
    {
        var result = _service.ValidateReturnInspection(
            EquipmentCondition.Good,
            EquipmentCondition.Good,
            false,
            new string('a', length)
        );

        Assert.Equal(expected, result.IsValid);
    }
}
