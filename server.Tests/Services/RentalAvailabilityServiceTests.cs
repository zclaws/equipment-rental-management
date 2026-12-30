
using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Enums;
using server.Models;
using server.Services;
using server.Tests.Helpers;
using Xunit;

namespace server.Tests.Services;

public class RentalAvailabilityServiceTests : IDisposable
{
    private readonly AppDbContext _context;
    private readonly RentalAvailabilityService _service;

    private static readonly DateOnly Today = new(2026, 12, 29);

    public RentalAvailabilityServiceTests()
    {
        _context = TestDbContextFactory.Create();
        _service = new RentalAvailabilityService(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
    }

    // =========================
    // Test helpers
    // =========================

    private Equipment CreateEquipment(bool isActive = true)
    {
        var equipment = new Equipment
        {
            Name = "Test Kayak",
            DailyPrice = 20m,
            IsActive = isActive,
            Category = new Category
            {
                Name = "Test Category"
            }
        };

        _context.Equipment.Add(equipment);
        _context.SaveChanges();

        return equipment;
    }

    private EquipmentUnit CreateUnit(
        Equipment equipment,
        EquipmentUnitStatus status = EquipmentUnitStatus.Available,
        EquipmentCondition condition = EquipmentCondition.Good)
    {
        var unitNumber = equipment.EquipmentUnits.Count + 1;

        var unit = new EquipmentUnit
        {
            EquipmentId = equipment.Id,
            Equipment = equipment,
            AssetTag = $"TEST-{equipment.Id}-{unitNumber}",
            UnitNumber = unitNumber,
            Status = status,
            Condition = condition
        };

        _context.EquipmentUnits.Add(unit);
        _context.SaveChanges();

        return unit;
    }

    private RentalItem CreateRentalItem(
        EquipmentUnit unit,
        DateOnly startDate,
        DateOnly dueDate,
        RentalItemStatus status = RentalItemStatus.Reserved)
    {
        var rental = new Rental
        {
            Status = RentalStatus.Active,
            Customer = new Customer
            {
                FirstName = "Test",
                LastName = "Customer",
                Email = $"{Guid.NewGuid():N}@example.com",
                IsActive = true
            }
        };

        var item = new RentalItem
        {
            Rental = rental,
            EquipmentUnit = unit,
            EquipmentUnitId = unit.Id,
            StartDate = startDate,
            DueDate = dueDate,
            Status = status,
            DailyPrice = 20m,
            LateFeeMultiplier = 1.50m
        };

        if (status == RentalItemStatus.Active ||
            status == RentalItemStatus.Returned)
        {
            item.CheckoutDate = startDate;
            item.CheckoutCondition = EquipmentCondition.Good;
        }

        if (status == RentalItemStatus.Returned)
        {
            item.ReturnDate = dueDate;
            item.ReturnCondition = EquipmentCondition.Good;
            item.FinalBaseCost =
                (dueDate.DayNumber - startDate.DayNumber + 1) * 20m;
            item.FinalLateFee = 0m;
        }

        _context.RentalItems.Add(item);
        _context.SaveChanges();

        return item;
    }

    // =========================
    // Reservation overlap
    // =========================

    [Theory]
    [InlineData(0, 1, false)]
    [InlineData(0, 2, true)]
    [InlineData(2, 5, true)]
    [InlineData(3, 4, true)]
    [InlineData(1, 6, true)]
    [InlineData(5, 7, true)]
    [InlineData(6, 8, false)]
    public async Task HasOverlappingRentalAsync_ChecksInclusiveDateRanges(
        int startOffset,
        int dueOffset,
        bool expected)
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        CreateRentalItem(
            unit,
            Today.AddDays(2),
            Today.AddDays(5)
        );

        var result = await _service.HasOverlappingRentalAsync(
            unit.Id,
            Today.AddDays(startOffset),
            Today.AddDays(dueOffset)
        );

        Assert.Equal(expected, result);
    }

    [Theory]
    [InlineData(RentalItemStatus.Reserved, true)]
    [InlineData(RentalItemStatus.Active, true)]
    [InlineData(RentalItemStatus.Returned, false)]
    [InlineData(RentalItemStatus.Cancelled, false)]
    public async Task HasOverlappingRentalAsync_OnlyOutstandingItemsBlockAvailability(
        RentalItemStatus status,
        bool expected)
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        CreateRentalItem(
            unit,
            Today.AddDays(-2),
            Today,
            status
        );

        var result = await _service.HasOverlappingRentalAsync(
            unit.Id,
            Today,
            Today.AddDays(2)
        );

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task HasOverlappingRentalAsync_ExcludedItem_DoesNotConflict()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.HasOverlappingRentalAsync(
            unit.Id,
            Today,
            Today.AddDays(3),
            excludeRentalItemId: item.Id
        );

        Assert.False(result);
    }

    [Fact]
    public async Task HasOverlappingRentalAsync_DifferentUnit_DoesNotConflict()
    {
        var equipment = CreateEquipment();

        var firstUnit = CreateUnit(equipment);
        var secondUnit = CreateUnit(equipment);

        CreateRentalItem(
            firstUnit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.HasOverlappingRentalAsync(
            secondUnit.Id,
            Today,
            Today.AddDays(3)
        );

        Assert.False(result);
    }

    // =========================
    // Overdue rentals
    // =========================

    [Theory]
    [InlineData(RentalItemStatus.Active, -1, true)]
    [InlineData(RentalItemStatus.Active, 0, false)]
    [InlineData(RentalItemStatus.Active, 1, false)]
    [InlineData(RentalItemStatus.Reserved, -1, false)]
    [InlineData(RentalItemStatus.Returned, -1, false)]
    [InlineData(RentalItemStatus.Cancelled, -1, false)]
    public async Task HasOverdueRentalAsync_OnlyOverdueBorrowedItemsCount(
        RentalItemStatus status,
        int dueOffset,
        bool expected)
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        CreateRentalItem(
            unit,
            Today.AddDays(-3),
            Today.AddDays(dueOffset),
            status
        );

        var result = await _service.HasOverdueRentalAsync(
            unit.Id,
            Today
        );

        Assert.Equal(expected, result);
    }

    // =========================
    // Reservation validation
    // =========================

    [Fact]
    public async Task ValidateReservationAsync_AvailableUnit_Succeeds()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today,
            Today.AddDays(2),
            Today
        );

        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateReservationAsync_NonexistentUnit_Fails()
    {
        var result = await _service.ValidateReservationAsync(
            999,
            Today,
            Today.AddDays(2),
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateReservationAsync_InactiveEquipment_Fails()
    {
        var equipment = CreateEquipment(isActive: false);
        var unit = CreateUnit(equipment);

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today,
            Today.AddDays(2),
            Today
        );

        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData(EquipmentCondition.Poor)]
    [InlineData(EquipmentCondition.Damaged)]
    public async Task ValidateReservationAsync_NonRentableCondition_Fails(
        EquipmentCondition condition)
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            condition: condition
        );

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today,
            Today.AddDays(2),
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateReservationAsync_OverlappingReservation_Fails()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        CreateRentalItem(
            unit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today.AddDays(2),
            Today.AddDays(5),
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateReservationAsync_OverdueUnit_FailsEvenForFutureDates()
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        CreateRentalItem(
            unit,
            Today.AddDays(-5),
            Today.AddDays(-1),
            RentalItemStatus.Active
        );

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today.AddDays(5),
            Today.AddDays(7),
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateReservationAsync_RentedUnitAvailableLater_Succeeds()
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        CreateRentalItem(
            unit,
            Today.AddDays(-1),
            Today.AddDays(2),
            RentalItemStatus.Active
        );

        var result = await _service.ValidateReservationAsync(
            unit.Id,
            Today.AddDays(3),
            Today.AddDays(5),
            Today
        );

        Assert.True(result.IsValid);
    }

    // =========================
    // Available equipment query
    // =========================

    [Fact]
    public async Task GetAvailableUnitsQuery_ReturnsOnlyEligibleUnits()
    {
        var equipment = CreateEquipment();

        var availableUnit = CreateUnit(equipment);

        var reservedUnit = CreateUnit(equipment);

        CreateRentalItem(
            reservedUnit,
            Today,
            Today.AddDays(3)
        );

        var overdueUnit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        CreateRentalItem(
            overdueUnit,
            Today.AddDays(-5),
            Today.AddDays(-1),
            RentalItemStatus.Active
        );

        CreateUnit(
            equipment,
            condition: EquipmentCondition.Damaged
        );

        var futureAvailableUnit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        CreateRentalItem(
            futureAvailableUnit,
            Today.AddDays(-2),
            Today,
            RentalItemStatus.Active
        );

        var otherEquipment = CreateEquipment();
        CreateUnit(otherEquipment);

        var result = await _service.GetAvailableUnitsQuery(
            equipment.Id,
            Today.AddDays(1),
            Today.AddDays(2),
            Today
        ).ToListAsync();

        Assert.Equal(2, result.Count);

        Assert.Contains(
            result,
            unit => unit.Id == availableUnit.Id
        );

        Assert.Contains(
            result,
            unit => unit.Id == futureAvailableUnit.Id
        );
    }

    // =========================
    // Checkout validation
    // =========================

    [Fact]
    public async Task ValidateCheckoutAsync_ValidReservation_Succeeds()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(2)
        );

        var result = await _service.ValidateCheckoutAsync(
            item.Id,
            Today,
            EquipmentCondition.Good,
            true,
            null
        );

        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateCheckoutAsync_UnitAlreadyRented_Fails()
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(2)
        );

        var result = await _service.ValidateCheckoutAsync(
            item.Id,
            Today,
            EquipmentCondition.Good,
            true,
            null
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateCheckoutAsync_ConflictingReservation_Fails()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(3)
        );

        CreateRentalItem(
            unit,
            Today.AddDays(2),
            Today.AddDays(5)
        );

        var result = await _service.ValidateCheckoutAsync(
            item.Id,
            Today,
            EquipmentCondition.Good,
            true,
            null
        );

        Assert.False(result.IsValid);
    }

    // =========================
    // Rescheduling
    // =========================

    [Fact]
    public async Task ValidateRescheduleAsync_OverlapsOwnReservation_Succeeds()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.ValidateRescheduleAsync(
            item.Id,
            Today.AddDays(1),
            Today.AddDays(4),
            Today
        );

        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateRescheduleAsync_OverlapsAnotherReservation_Fails()
    {
        var equipment = CreateEquipment();
        var unit = CreateUnit(equipment);

        var item = CreateRentalItem(
            unit,
            Today,
            Today.AddDays(2)
        );

        CreateRentalItem(
            unit,
            Today.AddDays(4),
            Today.AddDays(6)
        );

        var result = await _service.ValidateRescheduleAsync(
            item.Id,
            Today.AddDays(3),
            Today.AddDays(5),
            Today
        );

        Assert.False(result.IsValid);
    }

    // =========================
    // Equipment replacement
    // =========================

    [Fact]
    public async Task ValidateReplacementAsync_AvailableUnitOfSameType_Succeeds()
    {
        var equipment = CreateEquipment();

        var originalUnit = CreateUnit(equipment);
        var replacementUnit = CreateUnit(equipment);

        var item = CreateRentalItem(
            originalUnit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.ValidateReplacementAsync(
            item.Id,
            replacementUnit.Id,
            Today
        );

        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateReplacementAsync_DifferentEquipmentType_Fails()
    {
        var equipment = CreateEquipment();
        var otherEquipment = CreateEquipment();

        var originalUnit = CreateUnit(equipment);
        var replacementUnit = CreateUnit(otherEquipment);

        var item = CreateRentalItem(
            originalUnit,
            Today,
            Today.AddDays(3)
        );

        var result = await _service.ValidateReplacementAsync(
            item.Id,
            replacementUnit.Id,
            Today
        );

        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task ValidateReplacementAsync_ConflictingReplacementUnit_Fails()
    {
        var equipment = CreateEquipment();

        var originalUnit = CreateUnit(equipment);
        var replacementUnit = CreateUnit(equipment);

        var item = CreateRentalItem(
            originalUnit,
            Today,
            Today.AddDays(3)
        );

        CreateRentalItem(
            replacementUnit,
            Today.AddDays(1),
            Today.AddDays(4)
        );

        var result = await _service.ValidateReplacementAsync(
            item.Id,
            replacementUnit.Id,
            Today
        );

        Assert.False(result.IsValid);
    }

    // =========================
    // Rental extensions
    // =========================

    [Fact]
    public async Task ValidateExtensionAsync_NoConflicts_Succeeds()
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        var item = CreateRentalItem(
            unit,
            Today.AddDays(-2),
            Today.AddDays(2),
            RentalItemStatus.Active
        );

        var result = await _service.ValidateExtensionAsync(
            item.Id,
            Today.AddDays(5),
            Today,
            null,
            false
        );

        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task ValidateExtensionAsync_ConflictingFutureReservation_Fails()
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        var item = CreateRentalItem(
            unit,
            Today.AddDays(-2),
            Today.AddDays(2),
            RentalItemStatus.Active
        );

        CreateRentalItem(
            unit,
            Today.AddDays(4),
            Today.AddDays(6)
        );

        var result = await _service.ValidateExtensionAsync(
            item.Id,
            Today.AddDays(5),
            Today,
            null,
            false
        );

        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData(false, "Customer requested extension", false)]
    [InlineData(true, null, false)]
    [InlineData(true, "   ", false)]
    [InlineData(true, "Customer requested extension", true)]
    public async Task ValidateExtensionAsync_OverdueItem_RequiresConfirmationAndReason(
        bool confirmed,
        string? reason,
        bool expected)
    {
        var equipment = CreateEquipment();

        var unit = CreateUnit(
            equipment,
            EquipmentUnitStatus.Rented
        );

        var item = CreateRentalItem(
            unit,
            Today.AddDays(-5),
            Today.AddDays(-1),
            RentalItemStatus.Active
        );

        var result = await _service.ValidateExtensionAsync(
            item.Id,
            Today.AddDays(3),
            Today,
            reason,
            confirmed
        );

        Assert.Equal(expected, result.IsValid);
    }
}
