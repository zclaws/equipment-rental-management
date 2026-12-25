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
    private readonly EquipmentUnitService _equipmentUnitService;
    private readonly RentalAvailabilityService _availabilityService;
    private readonly BusinessDateProvider _businessDateProvider;
    private readonly RentalPricingService _pricingService;

    public EquipmentController(
    AppDbContext context,
    TransactionService transactionService,
    EquipmentUnitService equipmentUnitService,
    RentalAvailabilityService availabilityService,
    BusinessDateProvider businessDateProvider,
    RentalPricingService pricingService)
    {
        _context = context;
        _transactionService = transactionService;
        _equipmentUnitService = equipmentUnitService;
        _availabilityService = availabilityService;
        _businessDateProvider = businessDateProvider;
        _pricingService = pricingService;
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

    // GET: api/Equipment/paged
    [HttpGet("paged")]
    public async Task<IActionResult> GetPagedEquipment(
        [FromQuery] EquipmentQuery request)
    {
        var query = _context.Equipment
            .AsNoTracking()
            .AsQueryable();

        // Validate sorting field
        var sortBy = string.IsNullOrWhiteSpace(request.SortBy)
            ? "name"
            : request.SortBy.Trim().ToLowerInvariant();

        var allowedSortFields = new[]
        {
            "name",
            "category",
            "dailyprice",
            "availability",
            "status"
        };

        if (!allowedSortFields.Contains(sortBy))
        {
            return BadRequest("Invalid sorting field.");
        }

        // Search
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            // Escape PostgreSQL LIKE wildcard characters
            var escapedSearch = search
                .Replace("\\", "\\\\")
                .Replace("%", "\\%")
                .Replace("_", "\\_");

            var pattern = $"%{escapedSearch}%";

            query = query.Where(e =>
                EF.Functions.ILike(e.Name, pattern, "\\") ||
                EF.Functions.ILike(
                EF.Functions.Collate(e.Category!.Name, "C"),
                pattern,
                "\\"
                ) ||
                EF.Functions.ILike(
                    "EQ-" +
                    e.Id.ToString().PadLeft(4, '0'),
                    pattern,
                    "\\"
                )
            );
        }

        // Category filter
        if (request.CategoryId.HasValue)
        {
            query = query.Where(e =>
                e.CategoryId == request.CategoryId.Value
            );
        }

        // Active/inactive filter
        if (request.IsActive.HasValue)
        {
            query = query.Where(e =>
                e.IsActive == request.IsActive.Value
            );
        }

        // Count matching equipment before pagination
        var totalCount = await query.CountAsync();

        var totalPages = (int)Math.Ceiling(
            totalCount / (double)request.PageSize
        );

        // Keep the requested page within the valid range
        var page = Math.Min(
            request.Page,
            Math.Max(1, totalPages)
        );

        // Sort matching equipment before pagination
        IOrderedQueryable<Equipment> sortedQuery = sortBy switch
        {
            "category" => request.SortDescending
                ? query.OrderByDescending(e => e.Category!.Name)
                : query.OrderBy(e => e.Category!.Name),

            "dailyprice" => request.SortDescending
                ? query.OrderByDescending(e => e.DailyPrice)
                : query.OrderBy(e => e.DailyPrice),

            "availability" => request.SortDescending
                ? query.OrderByDescending(e =>
                    e.IsActive
                        ? e.EquipmentUnits.Count(u =>
                            u.Status == EquipmentUnitStatus.Available)
                        : 0)
                : query.OrderBy(e =>
                    e.IsActive
                        ? e.EquipmentUnits.Count(u =>
                            u.Status == EquipmentUnitStatus.Available)
                        : 0),

            "status" => request.SortDescending
                ? query.OrderByDescending(e => e.IsActive)
                : query.OrderBy(e => e.IsActive),

            _ => request.SortDescending
                ? query.OrderByDescending(e => e.Name)
                : query.OrderBy(e => e.Name)
        };

        var equipment = await sortedQuery
            .ThenBy(e => e.Id)
            .Skip((page - 1) * request.PageSize)
            .Take(request.PageSize)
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

        return Ok(new PaginatedResponse<object>
        {
            Items = equipment.Cast<object>().ToList(),
            Page = page,
            PageSize = request.PageSize,
            TotalCount = totalCount
        });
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
    public async Task<IActionResult> CreateEquipment(
    EquipmentCreateRequest request)
    {
        if (!_pricingService.HasValidMoneyPrecision(request.DailyPrice))
        {
            return BadRequest(
                "Daily price cannot have more than two decimal places."
            );
        }

        if (request.PurchasePrice.HasValue &&
            !_pricingService.HasValidMoneyPrecision(
                request.PurchasePrice.Value))
        {
            return BadRequest(
                "Purchase price cannot have more than two decimal places."
            );
        }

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

                    var units = await _equipmentUnitService.CreateUnitsAsync(
                        equipment.Id,
                        request.InitialQuantity,
                        request.InitialCondition,
                        request.PurchaseDate,
                        request.PurchasePrice,
                        request.UnitNotes
                    );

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
                                u.UnitNumber,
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
        if (!_pricingService.HasValidMoneyPrecision(request.DailyPrice))
        {
            return BadRequest(
                "Daily price cannot have more than two decimal places."
            );
        }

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
        if (id <= 0)
        {
            return BadRequest("Invalid equipment ID.");
        }

        var equipmentExists = await _context.Equipment
            .AsNoTracking()
            .AnyAsync(e => e.Id == id);

        if (!equipmentExists)
        {
            return NotFound("Equipment not found.");
        }

        var today = _businessDateProvider.GetToday();

        // Validate reservation dates using shared business rules
        var dateValidation =
            _availabilityService.ValidateReservationDates(
                startDate,
                dueDate,
                today
            );

        if (!dateValidation.IsValid)
        {
            return BadRequest(dateValidation.Message);
        }

        // Count all non-retired physical units
        var totalQuantity = await _context.EquipmentUnits
            .CountAsync(u =>
                u.EquipmentId == id &&
                u.Status != EquipmentUnitStatus.Retired
            );

        // Retrieve available units using shared availability rules
        var availableUnits = await _availabilityService
            .GetAvailableUnitsQuery(
                id,
                startDate,
                dueDate,
                today
            )
            .AsNoTracking()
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

    // GET: api/Equipment/statistics
    [HttpGet("statistics")]
    public async Task<IActionResult> GetEquipmentStatistics()
    {
        var statistics = await _context.EquipmentUnits
            .AsNoTracking()
            .GroupBy(u => 1)
            .Select(g => new
            {
                TotalQuantity = g.Count(u =>
                    u.Status != EquipmentUnitStatus.Retired),

                AvailableQuantity = g.Count(u =>
                    u.Status == EquipmentUnitStatus.Available &&
                    u.Equipment!.IsActive),

                RentedQuantity = g.Count(u =>
                    u.Status == EquipmentUnitStatus.Rented),

                MaintenanceQuantity = g.Count(u =>
                    u.Status == EquipmentUnitStatus.Maintenance)
            })
            .FirstOrDefaultAsync();

        return Ok(statistics ?? new
        {
            TotalQuantity = 0,
            AvailableQuantity = 0,
            RentedQuantity = 0,
            MaintenanceQuantity = 0
        });
    }
}