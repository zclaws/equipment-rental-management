using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Models;
using server.Enums;
using server.DTOs;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EquipmentController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;

    public EquipmentController(
        AppDbContext context,
        TransactionService transactionService)
    {
        _context = context;
        _transactionService = transactionService;
    }

    // GET: api/Equipment
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetEquipment()
    {
        var equipment = await _context.Equipment
            .Select(e => new
            {
                e.Id,
                EquipmentCode = $"EQ-{e.Id:D4}",
                e.Name,
                e.Description,
                e.DailyPrice,
                e.IsActive,
                e.CategoryId,
                CategoryName = e.Category!.Name,

                TotalQuantity = e.EquipmentUnits.Count(u =>
                    u.Status != EquipmentUnitStatus.Retired),

                AvailableQuantity = e.IsActive
                    ? e.EquipmentUnits.Count(u =>
                        u.Status == EquipmentUnitStatus.Available)
                    : 0,

                RentedQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Rented),

                MaintenanceQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Maintenance),

                RetiredQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Retired),

                e.CreatedAt,
                e.UpdatedAt
            })
            .ToListAsync();

        return Ok(equipment);
    }

    // GET: api/Equipment/1
    [HttpGet("{id}")]
    public async Task<ActionResult<object>> GetEquipmentById(int id)
    {
        var equipment = await _context.Equipment
            .Where(e => e.Id == id)
            .Select(e => new
            {
                e.Id,
                EquipmentCode = $"EQ-{e.Id:D4}",
                e.Name,
                e.Description,
                e.DailyPrice,
                e.IsActive,
                e.CategoryId,
                CategoryName = e.Category!.Name,

                TotalQuantity = e.EquipmentUnits.Count(u =>
                    u.Status != EquipmentUnitStatus.Retired),

                AvailableQuantity = e.IsActive
                    ? e.EquipmentUnits.Count(u =>
                        u.Status == EquipmentUnitStatus.Available)
                    : 0,

                RentedQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Rented),

                MaintenanceQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Maintenance),

                RetiredQuantity = e.EquipmentUnits.Count(u =>
                    u.Status == EquipmentUnitStatus.Retired),

                e.CreatedAt,
                e.UpdatedAt
            })
            .FirstOrDefaultAsync();

        if (equipment == null)
        {
            return NotFound();
        }

        return Ok(equipment);
    }

    // POST: api/Equipment
    [HttpPost]
    [HttpPost]
    public async Task<IActionResult> CreateEquipment(
    EquipmentCreateRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
        {
            var categoryExists = await _context.Categories
                .AnyAsync(c => c.Id == request.CategoryId);

            if (!categoryExists)
                return BadRequest("Category does not exist.");

            if (string.IsNullOrWhiteSpace(request.Name))
                return BadRequest("Equipment name is required.");

            if (!Enum.IsDefined(request.InitialCondition))
                return BadRequest("Invalid equipment condition.");

            var equipment = new Equipment
            {
                Name = request.Name.Trim(),
                Description = request.Description?.Trim(),
                DailyPrice = request.DailyPrice,
                CategoryId = request.CategoryId,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Equipment.Add(equipment);

            await _context.SaveChangesAsync();

            var units = new List<EquipmentUnit>();

            for (int i = 0; i < request.InitialQuantity; i++)
            {
                var unit = new EquipmentUnit
                {
                    EquipmentId = equipment.Id,

                    AssetTag = $"TEMP-{Guid.NewGuid():N}",

                    Condition = request.InitialCondition,

                    Status =
                        request.InitialCondition == EquipmentCondition.Poor ||
                        request.InitialCondition == EquipmentCondition.Damaged
                            ? EquipmentUnitStatus.Maintenance
                            : EquipmentUnitStatus.Available,

                    PurchaseDate = request.PurchaseDate,
                    PurchasePrice = request.PurchasePrice,
                    Notes = request.UnitNotes?.Trim(),

                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                units.Add(unit);
            }

            if (units.Count > 0)
            {
                _context.EquipmentUnits.AddRange(units);

                await _context.SaveChangesAsync();

                foreach (var unit in units)
                {
                    unit.AssetTag =
                        $"EQ-{equipment.Id:D4}-{unit.Id:D3}";
                }

                await _context.SaveChangesAsync();
            }

            return CreatedAtAction(
                nameof(GetEquipmentById),
                new { id = equipment.Id },
                new
                {
                    equipment.Id,
                    EquipmentCode = $"EQ-{equipment.Id:D4}",
                    equipment.Name,
                    equipment.Description,
                    equipment.DailyPrice,
                    equipment.CategoryId,
                    equipment.IsActive,

                    TotalQuantity = units.Count,

                    AvailableQuantity = units.Count(
                        u => u.Status == EquipmentUnitStatus.Available),

                    MaintenanceQuantity = units.Count(
                        u => u.Status == EquipmentUnitStatus.Maintenance),

                    EquipmentUnits = units.Select(u => new
                    {
                        u.Id,
                        u.AssetTag,
                        u.Status,
                        u.Condition
                    }).ToList()
                });
        });
    }

    // PUT: api/Equipment/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateEquipment(
        int id,
        EquipmentRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
            {
                var equipment = await _context.Equipment.FindAsync(id);

                if (equipment == null)
                {
                    return NotFound("Equipment not found.");
                }

                var categoryExists = await _context.Categories
                    .AnyAsync(c => c.Id == request.CategoryId);

                if (!categoryExists)
                {
                    return BadRequest("Category not found.");
                }

                var name = request.Name.Trim();

                if (string.IsNullOrWhiteSpace(name))
                {
                    return BadRequest("Equipment name is required.");
                }

                equipment.Name = name;
                equipment.Description = request.Description?.Trim();
                equipment.DailyPrice = request.DailyPrice;
                equipment.CategoryId = request.CategoryId;
                equipment.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return NoContent();
            });
    }

    // DELETE: api/Equipment/1
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteEquipment(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var equipment = await _context.Equipment.FindAsync(id);

            if (equipment == null)
            {
                return NotFound();
            }

            var hasEquipmentUnits = await _context.EquipmentUnits
                .AnyAsync(u => u.EquipmentId == id);

            if (hasEquipmentUnits)
            {
                return Conflict(
                    "This equipment has associated units and cannot " +
                    "be deleted. Deactivate it instead."
                );
            }

            _context.Equipment.Remove(equipment);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // GET: api/Equipment/1/availability
    [HttpGet("{id}/availability")]
    public async Task<ActionResult<object>> CheckAvailability(
        int id,
        DateOnly startDate,
        DateOnly dueDate)
    {
        var equipment = await _context.Equipment.FindAsync(id);

        if (equipment == null)
        {
            return NotFound();
        }

        if (startDate > dueDate)
        {
            return BadRequest(
                "Start date must be before or equal to the due date."
            );
        }

        var today = DateOnly.FromDateTime(DateTime.Today);

        if (startDate < today)
        {
            return BadRequest(
                "Start date cannot be in the past."
            );
        }

        var totalQuantity = await _context.EquipmentUnits
            .CountAsync(u =>
                u.EquipmentId == id &&
                u.Status != EquipmentUnitStatus.Retired
            );

        var availableUnits = await _context.EquipmentUnits
            .Where(u =>
                u.EquipmentId == id &&
                equipment.IsActive &&
                u.Status != EquipmentUnitStatus.Maintenance &&
                u.Status != EquipmentUnitStatus.Retired &&
                u.Condition != EquipmentCondition.Poor &&
                u.Condition != EquipmentCondition.Damaged &&
                !u.RentalItems.Any(ri =>
                    (
                        ri.Status == RentalItemStatus.Reserved ||
                        ri.Status == RentalItemStatus.Active
                    ) &&
                    (
                        (
                            ri.StartDate <= dueDate &&
                            ri.DueDate >= startDate
                        ) ||
                        (
                            ri.Status == RentalItemStatus.Active &&
                            ri.DueDate < today
                        )
                    )
                )
            )
            .OrderBy(u => u.Id)
            .Select(u => new
            {
                u.Id,
                u.AssetTag,
                u.Condition,
                u.Status
            })
            .ToListAsync();

        return Ok(new
        {
            EquipmentId = id,
            StartDate = startDate,
            DueDate = dueDate,
            TotalQuantity = totalQuantity,
            AvailableQuantity = availableUnits.Count,
            UnavailableQuantity =
                totalQuantity - availableUnits.Count,
            AvailableUnits = availableUnits
        });
    }
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateEquipmentStatus(
    int id,
    EquipmentStatusRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
            {
                var equipment = await _context.Equipment.FindAsync(id);

                if (equipment == null)
                {
                    return NotFound("Equipment not found.");
                }

                if (!request.IsActive.HasValue)
                {
                    return BadRequest("Equipment status is required.");
                }

                var newStatus = request.IsActive.Value;

                // No change is needed
                if (equipment.IsActive == newStatus)
                {
                    return NoContent();
                }

                // Validate before deactivating
                if (!newStatus)
                {
                    var hasOutstandingRentals = await _context.RentalItems
                        .AnyAsync(item =>
                            item.EquipmentUnit!.EquipmentId == id &&
                            (
                                item.Status == RentalItemStatus.Reserved ||
                                item.Status == RentalItemStatus.Active
                            )
                        );

                    if (hasOutstandingRentals)
                    {
                        return Conflict(
                            "This equipment has outstanding rentals or " +
                            "reservations and cannot be deactivated."
                        );
                    }

                    var hasRentedUnits = await _context.EquipmentUnits
                        .AnyAsync(unit =>
                            unit.EquipmentId == id &&
                            unit.Status == EquipmentUnitStatus.Rented
                        );

                    if (hasRentedUnits)
                    {
                        return Conflict(
                            "This equipment has rented units and " +
                            "cannot be deactivated."
                        );
                    }
                }

                equipment.IsActive = newStatus;
                equipment.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return NoContent();
            });
    }
}