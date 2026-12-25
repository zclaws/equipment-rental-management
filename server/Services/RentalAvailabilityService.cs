using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Enums;
using server.Models;

namespace server.Services;

public class RentalAvailabilityService
{
  private readonly AppDbContext _context;

  public RentalAvailabilityService(AppDbContext context)
  {
    _context = context;
  }

  // Validate reservation dates
  public RentalValidationResult ValidateReservationDates(
      DateOnly startDate,
      DateOnly dueDate,
      DateOnly today)
  {
    if (startDate > dueDate)
    {
      return RentalValidationResult.InvalidRequest(
          "Start date must be before or equal to the due date."
      );
    }

    if (startDate < today)
    {
      return RentalValidationResult.InvalidRequest(
          "Start date cannot be in the past."
      );
    }

    return RentalValidationResult.Success();
  }

  // Check whether the equipment condition permits renting
  public bool IsRentableCondition(
      EquipmentCondition condition)
  {
    return condition is
        EquipmentCondition.Excellent or
        EquipmentCondition.Good or
        EquipmentCondition.Fair;
  }

  // Validate the equipment unit's physical eligibility
  private RentalValidationResult ValidateReservableUnit(
      EquipmentUnit unit)
  {
    if (unit.Equipment?.IsActive != true)
    {
      return RentalValidationResult.Conflict(
          "The equipment product is inactive."
      );
    }

    if (unit.Status != EquipmentUnitStatus.Available &&
        unit.Status != EquipmentUnitStatus.Rented)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          $"cannot be reserved because its status is {unit.Status}."
      );
    }

    if (!IsRentableCondition(unit.Condition))
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          $"cannot be reserved because its condition is {unit.Condition}."
      );
    }

    return RentalValidationResult.Success();
  }

  // Check whether a unit has an overdue borrowed item
  public async Task<bool> HasOverdueRentalAsync(
      int equipmentUnitId,
      DateOnly today)
  {
    return await _context.RentalItems
        .AnyAsync(ri =>
            ri.EquipmentUnitId == equipmentUnitId &&
            ri.Status == RentalItemStatus.Active &&
            ri.DueDate < today
        );
  }

  // Build a query for overlapping outstanding rental items
  private IQueryable<RentalItem> GetOverlappingItemsQuery(
      int equipmentUnitId,
      DateOnly startDate,
      DateOnly dueDate,
      int? excludeRentalItemId = null)
  {
    var query = _context.RentalItems
        .Where(ri =>
            ri.EquipmentUnitId == equipmentUnitId &&
            (
                ri.Status == RentalItemStatus.Reserved ||
                ri.Status == RentalItemStatus.Active
            ) &&
            ri.StartDate <= dueDate &&
            ri.DueDate >= startDate
        );

    if (excludeRentalItemId.HasValue)
    {
      query = query.Where(ri =>
          ri.Id != excludeRentalItemId.Value
      );
    }

    return query;
  }

  // Check whether requested dates overlap another rental item
  public async Task<bool> HasOverlappingRentalAsync(
      int equipmentUnitId,
      DateOnly startDate,
      DateOnly dueDate,
      int? excludeRentalItemId = null)
  {
    return await GetOverlappingItemsQuery(
        equipmentUnitId,
        startDate,
        dueDate,
        excludeRentalItemId
    ).AnyAsync();
  }

  // Validate availability for an individual reservation
  public async Task<RentalValidationResult>
      ValidateReservationAsync(
          int equipmentUnitId,
          DateOnly startDate,
          DateOnly dueDate,
          DateOnly today,
          int? excludeRentalItemId = null)
  {
    if (equipmentUnitId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid equipment unit ID is required."
      );
    }

    var dateValidation = ValidateReservationDates(
        startDate,
        dueDate,
        today
    );

    if (!dateValidation.IsValid)
    {
      return dateValidation;
    }

    var unit = await _context.EquipmentUnits
        .AsNoTracking()
        .Include(u => u.Equipment)
        .FirstOrDefaultAsync(u =>
            u.Id == equipmentUnitId
        );

    if (unit == null)
    {
      return RentalValidationResult.NotFound(
          "Equipment unit not found."
      );
    }

    var unitValidation = ValidateReservableUnit(unit);

    if (!unitValidation.IsValid)
    {
      return unitValidation;
    }

    var hasOverdueRental = await HasOverdueRentalAsync(
        equipmentUnitId,
        today
    );

    if (hasOverdueRental)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          "has an overdue rental."
      );
    }

    var hasOverlap = await HasOverlappingRentalAsync(
        equipmentUnitId,
        startDate,
        dueDate,
        excludeRentalItemId
    );

    if (hasOverlap)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          "is unavailable for the requested dates."
      );
    }

    return RentalValidationResult.Success();
  }

  // Build a query for available equipment units
  public IQueryable<EquipmentUnit> GetAvailableUnitsQuery(
      int equipmentId,
      DateOnly startDate,
      DateOnly dueDate,
      DateOnly today)
  {
    return _context.EquipmentUnits
        .AsNoTracking()
        .Where(u =>
            u.EquipmentId == equipmentId &&
            u.Equipment!.IsActive &&

            (
                u.Status == EquipmentUnitStatus.Available ||
                u.Status == EquipmentUnitStatus.Rented
            ) &&

            (
                u.Condition == EquipmentCondition.Excellent ||
                u.Condition == EquipmentCondition.Good ||
                u.Condition == EquipmentCondition.Fair
            ) &&

            !u.RentalItems.Any(ri =>
                ri.Status == RentalItemStatus.Active &&
                ri.DueDate < today
            ) &&

            !u.RentalItems.Any(ri =>
                (
                    ri.Status == RentalItemStatus.Reserved ||
                    ri.Status == RentalItemStatus.Active
                ) &&
                ri.StartDate <= dueDate &&
                ri.DueDate >= startDate
            )
        );
  }

  // Validate whether checkout is within the reservation period
  public RentalValidationResult ValidateCheckoutDate(
      DateOnly startDate,
      DateOnly dueDate,
      DateOnly today)
  {
    if (today < startDate)
    {
      return RentalValidationResult.Conflict(
          "Checkout is not allowed before the reservation start date. " +
          "Reschedule the reservation first."
      );
    }

    if (today > dueDate)
    {
      return RentalValidationResult.Conflict(
          "This reservation has expired. " +
          "Reschedule or cancel the reservation."
      );
    }

    return RentalValidationResult.Success();
  }

  // Validate the staff checkout inspection
  public RentalValidationResult ValidateCheckoutInspection(
      EquipmentCondition? checkoutCondition,
      bool confirmInspection,
      string? checkoutNotes)
  {
    if (!confirmInspection)
    {
      return RentalValidationResult.InvalidRequest(
          "The equipment inspection must be confirmed before checkout."
      );
    }

    if (!checkoutCondition.HasValue)
    {
      return RentalValidationResult.InvalidRequest(
          "Checkout condition is required."
      );
    }

    if (!Enum.IsDefined(checkoutCondition.Value))
    {
      return RentalValidationResult.InvalidRequest(
          "Invalid checkout condition."
      );
    }

    if (!IsRentableCondition(checkoutCondition.Value))
    {
      return RentalValidationResult.Conflict(
          "Equipment in Poor or Damaged condition cannot be checked out. " +
          "Update the equipment condition through equipment management."
      );
    }

    if (checkoutNotes != null &&
        checkoutNotes.Length > 1000)
    {
      return RentalValidationResult.InvalidRequest(
          "Checkout notes cannot exceed 1000 characters."
      );
    }

    return RentalValidationResult.Success();
  }

  // Validate availability for checking out a reserved item
  public async Task<RentalValidationResult> ValidateCheckoutAsync(
      int rentalItemId,
      DateOnly today,
      EquipmentCondition? checkoutCondition,
      bool confirmInspection,
      string? checkoutNotes)
  {
    if (rentalItemId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid rental item ID is required."
      );
    }

    var item = await _context.RentalItems
        .AsNoTracking()
        .Include(ri => ri.Rental)
        .Include(ri => ri.EquipmentUnit)
            .ThenInclude(u => u!.Equipment)
        .FirstOrDefaultAsync(ri =>
            ri.Id == rentalItemId
        );

    if (item == null)
    {
      return RentalValidationResult.NotFound(
          "Rental item not found."
      );
    }

    // Validate parent rental
    if (item.Rental?.Status != RentalStatus.Active)
    {
      return RentalValidationResult.Conflict(
          "Only items belonging to an active rental can be checked out."
      );
    }

    // Validate rental item status
    if (item.Status != RentalItemStatus.Reserved)
    {
      return RentalValidationResult.Conflict(
          "Only reserved rental items can be checked out."
      );
    }

    // Validate checkout date
    var dateValidation = ValidateCheckoutDate(
        item.StartDate,
        item.DueDate,
        today
    );

    if (!dateValidation.IsValid)
    {
      return dateValidation;
    }

    var unit = item.EquipmentUnit;

    if (unit == null)
    {
      return RentalValidationResult.NotFound(
          "The assigned equipment unit was not found."
      );
    }

    // Validate parent equipment
    if (unit.Equipment?.IsActive != true)
    {
      return RentalValidationResult.Conflict(
          "The equipment product is inactive."
      );
    }

    // Checkout requires physical availability
    if (unit.Status != EquipmentUnitStatus.Available)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} cannot be checked out " +
          $"because its status is {unit.Status}."
      );
    }

    // Validate the currently recorded condition
    if (!IsRentableCondition(unit.Condition))
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} cannot be checked out " +
          $"because its condition is {unit.Condition}."
      );
    }

    // Protect against inconsistent inventory records
    var hasActiveRental = await _context.RentalItems
        .AnyAsync(ri =>
            ri.EquipmentUnitId == unit.Id &&
            ri.Status == RentalItemStatus.Active
        );

    if (hasActiveRental)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} already has " +
          "an active borrowed rental item."
      );
    }

    // Check for conflicting outstanding reservations
    var hasOverlap = await HasOverlappingRentalAsync(
        unit.Id,
        today,
        item.DueDate,
        item.Id
    );

    if (hasOverlap)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} has another " +
          "conflicting reservation."
      );
    }

    // Validate the physical inspection
    var inspectionValidation = ValidateCheckoutInspection(
        checkoutCondition,
        confirmInspection,
        checkoutNotes
    );

    if (!inspectionValidation.IsValid)
    {
      return inspectionValidation;
    }

    return RentalValidationResult.Success();
  }

  // Validate rescheduling an existing reservation
  public async Task<RentalValidationResult> ValidateRescheduleAsync(
      int rentalItemId,
      DateOnly newStartDate,
      DateOnly newDueDate,
      DateOnly today)
  {
    if (rentalItemId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid rental item ID is required."
      );
    }

    var item = await _context.RentalItems
        .AsNoTracking()
        .Include(ri => ri.Rental)
        .FirstOrDefaultAsync(ri =>
            ri.Id == rentalItemId
        );

    if (item == null)
    {
      return RentalValidationResult.NotFound(
          "Rental item not found."
      );
    }

    if (item.Rental?.Status != RentalStatus.Active)
    {
      return RentalValidationResult.Conflict(
          "Only items belonging to an active rental " +
          "can be rescheduled."
      );
    }

    if (item.Status != RentalItemStatus.Reserved)
    {
      return RentalValidationResult.Conflict(
          "Only reserved rental items can be rescheduled."
      );
    }

    return await ValidateReservationAsync(
        item.EquipmentUnitId,
        newStartDate,
        newDueDate,
        today,
        excludeRentalItemId: item.Id
    );
  }

  // Validate replacing the assigned equipment unit
  public async Task<RentalValidationResult> ValidateReplacementAsync(
      int rentalItemId,
      int newEquipmentUnitId,
      DateOnly today)
  {
    if (rentalItemId <= 0 || newEquipmentUnitId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "Valid rental item and equipment unit IDs are required."
      );
    }

    var item = await _context.RentalItems
        .AsNoTracking()
        .Include(ri => ri.Rental)
        .Include(ri => ri.EquipmentUnit)
        .FirstOrDefaultAsync(ri =>
            ri.Id == rentalItemId
        );

    if (item == null)
    {
      return RentalValidationResult.NotFound(
          "Rental item not found."
      );
    }

    if (item.Rental?.Status != RentalStatus.Active)
    {
      return RentalValidationResult.Conflict(
          "Only items belonging to an active rental " +
          "can have their equipment replaced."
      );
    }

    if (item.Status != RentalItemStatus.Reserved)
    {
      return RentalValidationResult.Conflict(
          "Only reserved rental items can have " +
          "their equipment replaced."
      );
    }

    if (item.EquipmentUnit == null)
    {
      return RentalValidationResult.NotFound(
          "The original equipment unit was not found."
      );
    }

    if (newEquipmentUnitId == item.EquipmentUnitId)
    {
      return RentalValidationResult.InvalidRequest(
          "Select a different equipment unit."
      );
    }

    if (item.DueDate < today)
    {
      return RentalValidationResult.Conflict(
          "This reservation has expired. " +
          "Reschedule the reservation before replacing its equipment."
      );
    }

    var newUnit = await _context.EquipmentUnits
        .AsNoTracking()
        .Include(u => u.Equipment)
        .FirstOrDefaultAsync(u =>
            u.Id == newEquipmentUnitId
        );

    if (newUnit == null)
    {
      return RentalValidationResult.NotFound(
          "The replacement equipment unit was not found."
      );
    }

    if (newUnit.EquipmentId != item.EquipmentUnit.EquipmentId)
    {
      return RentalValidationResult.Conflict(
          "The replacement unit must belong to " +
          "the same equipment type."
      );
    }

    var unitValidation = ValidateReservableUnit(newUnit);

    if (!unitValidation.IsValid)
    {
      return unitValidation;
    }

    var hasOverdueRental = await HasOverdueRentalAsync(
        newEquipmentUnitId,
        today
    );

    if (hasOverdueRental)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {newUnit.AssetTag} " +
          "has an overdue rental."
      );
    }

    // Check the entire original reservation period
    var hasOverlap = await HasOverlappingRentalAsync(
        newEquipmentUnitId,
        item.StartDate,
        item.DueDate,
        excludeRentalItemId: item.Id
    );

    if (hasOverlap)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {newUnit.AssetTag} " +
          "is unavailable for the requested reservation dates."
      );
    }

    return RentalValidationResult.Success();
  }

  // Validate extending a borrowed rental item
  public async Task<RentalValidationResult> ValidateExtensionAsync(
      int rentalItemId,
      DateOnly newDueDate,
      DateOnly today,
      string? reason,
      bool confirmOverdueExtension)
  {
    if (rentalItemId <= 0)
    {
      return RentalValidationResult.InvalidRequest(
          "A valid rental item ID is required."
      );
    }

    if (reason != null && reason.Length > 1000)
    {
      return RentalValidationResult.InvalidRequest(
          "Extension reason cannot exceed 1000 characters."
      );
    }

    var item = await _context.RentalItems
        .AsNoTracking()
        .Include(ri => ri.Rental)
        .Include(ri => ri.EquipmentUnit)
            .ThenInclude(u => u!.Equipment)
        .FirstOrDefaultAsync(ri =>
            ri.Id == rentalItemId
        );

    if (item == null)
    {
      return RentalValidationResult.NotFound(
          "Rental item not found."
      );
    }

    if (item.Rental?.Status != RentalStatus.Active)
    {
      return RentalValidationResult.Conflict(
          "Only items belonging to an active rental " +
          "can be extended."
      );
    }

    if (item.Status != RentalItemStatus.Active)
    {
      return RentalValidationResult.Conflict(
          "Only borrowed rental items can be extended."
      );
    }

    if (!item.CheckoutDate.HasValue)
    {
      return RentalValidationResult.Conflict(
          "The rental item does not have a valid checkout date."
      );
    }

    if (newDueDate <= item.DueDate)
    {
      return RentalValidationResult.InvalidRequest(
          "The new due date must be later than " +
          "the current due date."
      );
    }

    if (newDueDate < today)
    {
      return RentalValidationResult.InvalidRequest(
          "The new due date cannot be in the past."
      );
    }

    var isOverdue = item.DueDate < today;

    if (isOverdue)
    {
      if (!confirmOverdueExtension)
      {
        return RentalValidationResult.InvalidRequest(
            "The overdue extension must be explicitly confirmed."
        );
      }

      if (string.IsNullOrWhiteSpace(reason))
      {
        return RentalValidationResult.InvalidRequest(
            "A reason is required when extending " +
            "an overdue rental item."
        );
      }
    }

    var unit = item.EquipmentUnit;

    if (unit == null)
    {
      return RentalValidationResult.NotFound(
          "The assigned equipment unit was not found."
      );
    }

    if (unit.Equipment?.IsActive != true)
    {
      return RentalValidationResult.Conflict(
          "The equipment product is inactive."
      );
    }

    if (unit.Status != EquipmentUnitStatus.Rented)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          "is not recorded as currently rented."
      );
    }

    if (!IsRentableCondition(unit.Condition))
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} " +
          "is not in a rentable condition."
      );
    }

    // Protect against inconsistent inventory records
    var hasOtherActiveRental = await _context.RentalItems
        .AnyAsync(ri =>
            ri.EquipmentUnitId == unit.Id &&
            ri.Id != item.Id &&
            ri.Status == RentalItemStatus.Active
        );

    if (hasOtherActiveRental)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} has another " +
          "active borrowed rental item."
      );
    }

    // Check the additional rental period
    var extensionStartDate = item.DueDate.AddDays(1);

    var hasOverlap = await HasOverlappingRentalAsync(
        unit.Id,
        extensionStartDate,
        newDueDate,
        excludeRentalItemId: item.Id
    );

    if (hasOverlap)
    {
      return RentalValidationResult.Conflict(
          $"Equipment unit {unit.AssetTag} has a conflicting " +
          "reservation during the requested extension period."
      );
    }

    return RentalValidationResult.Success();
  }

  // Determine whether equipment condition has deteriorated
  public bool HasConditionDeteriorated(
      EquipmentCondition checkoutCondition,
      EquipmentCondition returnCondition)
  {
    static int GetConditionRank(
        EquipmentCondition condition)
    {
      return condition switch
      {
        EquipmentCondition.Excellent => 0,
        EquipmentCondition.Good => 1,
        EquipmentCondition.Fair => 2,
        EquipmentCondition.Poor => 3,
        EquipmentCondition.Damaged => 4,

        _ => throw new ArgumentOutOfRangeException(
            nameof(condition),
            "Invalid equipment condition."
        )
      };
    }

    return GetConditionRank(returnCondition) >
        GetConditionRank(checkoutCondition);
  }

  // Determine whether returned equipment requires maintenance
  public bool RequiresMaintenanceOnReturn(
      EquipmentCondition returnCondition,
      bool maintenanceRequested)
  {
    if (!Enum.IsDefined(returnCondition))
    {
      throw new ArgumentOutOfRangeException(
          nameof(returnCondition),
          "Invalid return condition."
      );
    }

    return maintenanceRequested ||
        !IsRentableCondition(returnCondition);
  }

  // Validate return inspection information
  public RentalValidationResult ValidateReturnInspection(
      EquipmentCondition? checkoutCondition,
      EquipmentCondition? returnCondition,
      bool maintenanceRequested,
      string? returnNotes)
  {
    // Validate the historical checkout condition
    if (!checkoutCondition.HasValue ||
        !Enum.IsDefined(checkoutCondition.Value))
    {
      return RentalValidationResult.Conflict(
          "The rental item does not have a valid " +
          "recorded checkout condition."
      );
    }

    // Return condition is required
    if (!returnCondition.HasValue)
    {
      return RentalValidationResult.InvalidRequest(
          "Return condition is required."
      );
    }

    // Validate the submitted condition
    if (!Enum.IsDefined(returnCondition.Value))
    {
      return RentalValidationResult.InvalidRequest(
          "Invalid return condition."
      );
    }

    // Validate return notes length
    if (returnNotes != null &&
        returnNotes.Length > 1000)
    {
      return RentalValidationResult.InvalidRequest(
          "Return notes cannot exceed 1000 characters."
      );
    }

    // Determine whether condition has deteriorated
    var hasDeteriorated = HasConditionDeteriorated(
        checkoutCondition.Value,
        returnCondition.Value
    );

    // Determine whether maintenance is required
    var requiresMaintenance =
        RequiresMaintenanceOnReturn(
            returnCondition.Value,
            maintenanceRequested
        );

    // Require notes when maintenance is necessary
    if (requiresMaintenance &&
        string.IsNullOrWhiteSpace(returnNotes))
    {
      return RentalValidationResult.InvalidRequest(
          "Return notes are required when equipment " +
          "requires maintenance."
      );
    }

    // Require notes when condition has deteriorated
    if (hasDeteriorated &&
        string.IsNullOrWhiteSpace(returnNotes))
    {
      return RentalValidationResult.InvalidRequest(
          "Return notes are required when equipment " +
          "condition has deteriorated."
      );
    }

    return RentalValidationResult.Success();
  }
}