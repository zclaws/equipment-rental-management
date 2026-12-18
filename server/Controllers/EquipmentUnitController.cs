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
public class EquipmentUnitController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;
    private readonly EquipmentUnitService _equipmentUnitService;

    public EquipmentUnitController(
        AppDbContext context,
        TransactionService transactionService,
        EquipmentUnitService equipmentUnitService)
    {
        _context = context;
        _transactionService = transactionService;
        _equipmentUnitService = equipmentUnitService;
    }

    // GET: api/EquipmentUnit
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetUnits()
    {
        var units = await _context.EquipmentUnits
            .Select(u => new
            {
                u.Id,
                u.UnitNumber,
                u.AssetTag,
                u.EquipmentId,
                EquipmentName = u.Equipment!.Name,
                EquipmentIsActive = u.Equipment!.IsActive,
                u.Status,
                u.Condition,
                u.PurchaseDate,
                u.PurchasePrice,
                u.Notes,
                u.CreatedAt,
                u.UpdatedAt
            })
            .ToListAsync();

        return Ok(units);
    }

    // GET: api/EquipmentUnit/1
    [HttpGet("{id}")]
    public async Task<ActionResult<object>> GetUnitById(int id)
    {
        var unit = await _context.EquipmentUnits
            .Where(u => u.Id == id)
            .Select(u => new
            {
                u.Id,
                u.UnitNumber,
                u.AssetTag,
                u.EquipmentId,
                EquipmentName = u.Equipment!.Name,
                EquipmentIsActive = u.Equipment!.IsActive,
                u.Status,
                u.Condition,
                u.PurchaseDate,
                u.PurchasePrice,
                u.Notes,
                u.CreatedAt,
                u.UpdatedAt
            })
            .FirstOrDefaultAsync();

        if (unit == null)
        {
            return NotFound();
        }

        return Ok(unit);
    }

    // GET: api/EquipmentUnit/equipment/1
    [HttpGet("equipment/{equipmentId}")]
    public async Task<ActionResult<IEnumerable<object>>> GetUnitsByEquipment(
        int equipmentId)
    {
        var equipmentExists = await _context.Equipment
            .AnyAsync(e => e.Id == equipmentId);

        if (!equipmentExists)
        {
            return NotFound("Equipment does not exist.");
        }

        var units = await _context.EquipmentUnits
            .Where(u => u.EquipmentId == equipmentId)
            .Select(u => new
            {
                u.Id,
                u.UnitNumber,
                u.AssetTag,
                u.EquipmentId,
                EquipmentIsActive = u.Equipment!.IsActive,
                u.Status,
                u.Condition,
                u.PurchaseDate,
                u.PurchasePrice,
                u.Notes,
                u.CreatedAt,
                u.UpdatedAt
            })
            .ToListAsync();

        return Ok(units);
    }

    // GET: api/EquipmentUnit/equipment/1/paged
    [HttpGet("equipment/{equipmentId}/paged")]
    public async Task<IActionResult> GetPagedUnitsByEquipment(
        int equipmentId,
        [FromQuery] EquipmentUnitQuery request)
    {
        // Validate equipment
        var equipmentExists = await _context.Equipment
            .AnyAsync(e => e.Id == equipmentId);

        if (!equipmentExists)
        {
            return NotFound("Equipment does not exist.");
        }

        // Validate status filter
        if (request.Status.HasValue &&
            !Enum.IsDefined(request.Status.Value))
        {
            return BadRequest("Invalid equipment status.");
        }

        // Validate condition filter
        if (request.Condition.HasValue &&
            !Enum.IsDefined(request.Condition.Value))
        {
            return BadRequest("Invalid equipment condition.");
        }

        // Validate sorting field
        var sortBy = string.IsNullOrWhiteSpace(request.SortBy)
            ? "assettag"
            : request.SortBy.Trim().ToLowerInvariant();

        var allowedSortFields = new[]
        {
        "assettag",
        "condition",
        "status",
        "purchasedate",
        "purchaseprice"
    };

        if (!allowedSortFields.Contains(sortBy))
        {
            return BadRequest("Invalid sorting field.");
        }

        // Base query
        var query = _context.EquipmentUnits
            .AsNoTracking()
            .Where(u => u.EquipmentId == equipmentId);

        // Search by asset tag
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            var escapedSearch = search
                .Replace("\\", "\\\\")
                .Replace("%", "\\%")
                .Replace("_", "\\_");

            var pattern = $"%{escapedSearch}%";

            query = query.Where(u =>
                EF.Functions.ILike(
                    u.AssetTag,
                    pattern,
                    "\\"
                )
            );
        }

        // Status filter
        if (request.Status.HasValue)
        {
            query = query.Where(u =>
                u.Status == request.Status.Value
            );
        }

        // Condition filter
        if (request.Condition.HasValue)
        {
            query = query.Where(u =>
                u.Condition == request.Condition.Value
            );
        }

        // Count matching units before pagination
        var totalCount = await query.CountAsync();

        var totalPages = (int)Math.Ceiling(
            totalCount / (double)request.PageSize
        );

        // Keep requested page within the valid range
        var page = Math.Min(
            request.Page,
            Math.Max(1, totalPages)
        );

        // Sort matching units before pagination
        IOrderedQueryable<EquipmentUnit> sortedQuery =
            sortBy switch
            {
                "condition" => request.SortDescending
                ? query.OrderByDescending(u =>
                    u.Condition == EquipmentCondition.Excellent ? 0 :
                    u.Condition == EquipmentCondition.Good ? 1 :
                    u.Condition == EquipmentCondition.Fair ? 2 :
                    u.Condition == EquipmentCondition.Poor ? 3 : 4)
                : query.OrderBy(u =>
                    u.Condition == EquipmentCondition.Excellent ? 0 :
                    u.Condition == EquipmentCondition.Good ? 1 :
                    u.Condition == EquipmentCondition.Fair ? 2 :
                    u.Condition == EquipmentCondition.Poor ? 3 : 4),

                "status" => request.SortDescending
                ? query.OrderByDescending(u =>
                    u.Status == EquipmentUnitStatus.Available ? 0 :
                    u.Status == EquipmentUnitStatus.Rented ? 1 :
                    u.Status == EquipmentUnitStatus.Maintenance ? 2 : 3)
                : query.OrderBy(u =>
                    u.Status == EquipmentUnitStatus.Available ? 0 :
                    u.Status == EquipmentUnitStatus.Rented ? 1 :
                    u.Status == EquipmentUnitStatus.Maintenance ? 2 : 3),

                "purchasedate" => request.SortDescending
                ? query
                    .OrderBy(u => u.PurchaseDate == null)
                    .ThenByDescending(u => u.PurchaseDate)
                : query
                    .OrderBy(u => u.PurchaseDate == null)
                    .ThenBy(u => u.PurchaseDate),

                "purchaseprice" => request.SortDescending
                ? query
                    .OrderBy(u => u.PurchasePrice == null)
                    .ThenByDescending(u => u.PurchasePrice)
                : query
                    .OrderBy(u => u.PurchasePrice == null)
                    .ThenBy(u => u.PurchasePrice),

                _ => request.SortDescending
                ? query.OrderByDescending(u => u.UnitNumber)
                : query.OrderBy(u => u.UnitNumber)
            };

        // Apply pagination
        var units = await sortedQuery
            .ThenBy(u => u.Id)
            .Skip((page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(u => new
            {
                u.Id,
                u.UnitNumber,
                u.AssetTag,
                u.EquipmentId,
                EquipmentIsActive = u.Equipment!.IsActive,
                u.Status,
                u.Condition,
                u.PurchaseDate,
                u.PurchasePrice,
                u.Notes,
                u.CreatedAt,
                u.UpdatedAt
            })
            .ToListAsync();

        return Ok(new PaginatedResponse<object>
        {
            Items = units.Cast<object>().ToList(),
            Page = page,
            PageSize = request.PageSize,
            TotalCount = totalCount
        });
    }

    // POST: api/EquipmentUnit
    [HttpPost]
    public async Task<IActionResult> CreateUnits(
        EquipmentUnitRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
            {
                var equipment = await _context.Equipment
                    .FindAsync(request.EquipmentId);

                if (equipment == null)
                {
                    return NotFound("Equipment not found.");
                }

                if (!equipment.IsActive)
                {
                    return Conflict(
                        "Cannot add units to inactive equipment."
                    );
                }

                if (!Enum.IsDefined(request.Condition))
                {
                    return BadRequest("Invalid equipment condition.");
                }

                var units = await _equipmentUnitService.CreateUnitsAsync(
                    equipment.Id,
                    request.Quantity,
                    request.Condition,
                    request.PurchaseDate,
                    request.PurchasePrice,
                    request.Notes
                );

                return StatusCode(201, units.Select(u => new
                {
                    u.Id,
                    u.UnitNumber,
                    u.AssetTag,
                    u.EquipmentId,
                    u.Status,
                    u.Condition,
                    u.PurchaseDate,
                    u.PurchasePrice,
                    u.Notes,
                    u.CreatedAt,
                    u.UpdatedAt
                }));
            });
    }

    // PUT: api/EquipmentUnit/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateUnit(
        int id,
        EquipmentUnitUpdateRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var unit = await _context.EquipmentUnits
                .FindAsync(id);

            if (unit == null)
            {
                return NotFound();
            }

            if (unit.Status == EquipmentUnitStatus.Retired)
            {
                return Conflict(
                    "Retired units cannot be modified."
                );
            }

            if (unit.Status == EquipmentUnitStatus.Rented)
            {
                return Conflict(
                    "Rented units must be updated through the return process."
                );
            }

            if (!Enum.IsDefined(request.Condition))
            {
                return BadRequest(
                    "Invalid equipment condition."
                );
            }

            unit.Condition = request.Condition;
            unit.PurchaseDate = request.PurchaseDate;
            unit.PurchasePrice = request.PurchasePrice;
            unit.Notes = request.Notes?.Trim();
            unit.UpdatedAt = DateTime.UtcNow;

            if (unit.Condition == EquipmentCondition.Damaged ||
                unit.Condition == EquipmentCondition.Poor)
            {
                unit.Status = EquipmentUnitStatus.Maintenance;
            }

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // PATCH: api/EquipmentUnit/1/status
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        EquipmentUnitStatusRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var unit = await _context.EquipmentUnits
                .Include(u => u.Equipment)
                .FirstOrDefaultAsync(u => u.Id == id);

            if (unit == null)
            {
                return NotFound();
            }

            if (request.Status == null ||
                !Enum.IsDefined(request.Status.Value))
            {
                return BadRequest("Invalid equipment status.");
            }

            var newStatus = request.Status.Value;

            if (unit.Status == newStatus)
            {
                return NoContent();
            }

            if (unit.Status == EquipmentUnitStatus.Retired)
            {
                return Conflict(
                    "Retired units cannot be reactivated."
                );
            }

            if (unit.Status == EquipmentUnitStatus.Rented)
            {
                return Conflict(
                    "Rented units must be returned through the rental process."
                );
            }

            if (newStatus == EquipmentUnitStatus.Rented)
            {
                return BadRequest(
                    "Use the rental process to rent equipment."
                );
            }

            // Prevent retirement when outstanding rentals exist
            if (newStatus == EquipmentUnitStatus.Retired)
            {
                var hasOutstandingRentals =
                    await _context.RentalItems.AnyAsync(ri =>
                        ri.EquipmentUnitId == id &&
                        (
                            ri.Status == RentalItemStatus.Reserved ||
                            ri.Status == RentalItemStatus.Active
                        )
                    );

                if (hasOutstandingRentals)
                {
                    return Conflict(
                        "This unit has outstanding reservations " +
                        "or rentals and cannot be retired."
                    );
                }
            }

            if (newStatus == EquipmentUnitStatus.Available)
            {
                if (unit.Equipment?.IsActive != true)
                {
                    return Conflict(
                        "The equipment product is inactive."
                    );
                }

                if (unit.Condition == EquipmentCondition.Damaged ||
                    unit.Condition == EquipmentCondition.Poor)
                {
                    return Conflict(
                        "The unit must be repaired before becoming available."
                    );
                }
            }

            unit.Status = newStatus;
            unit.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // GET: api/EquipmentUnit/1/reservations
    [HttpGet("{id}/reservations")]
    public async Task<ActionResult<IEnumerable<object>>>
        GetUnitReservations(int id)
    {
        var unitExists = await _context.EquipmentUnits
            .AnyAsync(u => u.Id == id);

        if (!unitExists)
        {
            return NotFound("Equipment unit does not exist.");
        }

        var reservations = await _context.RentalItems
            .Where(ri =>
                ri.EquipmentUnitId == id &&
                (
                    ri.Status == RentalItemStatus.Reserved ||
                    ri.Status == RentalItemStatus.Active
                )
            )
            .OrderBy(ri => ri.StartDate)
            .Select(ri => new
            {
                ri.Id,
                ri.RentalId,
                ri.EquipmentUnitId,
                CustomerName =
                    ri.Rental!.Customer!.FirstName + " " +
                    ri.Rental.Customer.LastName,
                ri.StartDate,
                ri.DueDate,
                ri.Status,

                RequiresAttention =
                    ri.Status == RentalItemStatus.Reserved &&
                    (
                        ri.EquipmentUnit!.Status ==
                            EquipmentUnitStatus.Maintenance ||
                        ri.EquipmentUnit.Status ==
                            EquipmentUnitStatus.Retired ||
                        !ri.EquipmentUnit.Equipment!.IsActive
                    )
            })
            .ToListAsync();

        return Ok(reservations);
    }

    // GET: api/EquipmentUnit/1/history
    [HttpGet("{id}/history")]
    public async Task<ActionResult<IEnumerable<object>>>
        GetUnitRentalHistory(int id)
    {
        var unitExists = await _context.EquipmentUnits
            .AnyAsync(u => u.Id == id);

        if (!unitExists)
        {
            return NotFound("Equipment unit does not exist.");
        }

        var history = await _context.RentalItems
            .Where(ri =>
                ri.EquipmentUnitId == id &&
                (
                    ri.Status == RentalItemStatus.Returned ||
                    ri.Status == RentalItemStatus.Cancelled
                )
            )
            .OrderByDescending(ri => ri.ReturnDate ?? ri.StartDate)
            .ThenByDescending(ri => ri.Id)
            .Select(ri => new
            {
                ri.Id,
                ri.RentalId,
                ri.EquipmentUnitId,

                CustomerName =
                    ri.Rental!.Customer!.FirstName + " " +
                    ri.Rental.Customer.LastName,

                ri.StartDate,
                ri.DueDate,
                ri.CheckoutDate,
                ri.ReturnDate,
                ri.Status,
                ri.CheckoutCondition,
                ri.ReturnCondition,
                ri.ReturnNotes
            })
            .ToListAsync();

        return Ok(history);
    }

    // GET: api/EquipmentUnit/1/history/paged
    [HttpGet("{id}/history/paged")]
    public async Task<IActionResult> GetPagedUnitRentalHistory(
        int id,
        [FromQuery] PaginationRequest request)
    {
        // Validate equipment unit
        var unitExists = await _context.EquipmentUnits
            .AnyAsync(u => u.Id == id);

        if (!unitExists)
        {
            return NotFound("Equipment unit does not exist.");
        }

        // Validate sorting field
        var sortBy = string.IsNullOrWhiteSpace(request.SortBy)
            ? "historydate"
            : request.SortBy.Trim().ToLowerInvariant();

        var allowedSortFields = new[]
        {
        "historydate",
        "rentalid",
        "customername",
        "startdate",
        "checkoutdate",
        "status",
        "returncondition"
    };

        if (!allowedSortFields.Contains(sortBy))
        {
            return BadRequest("Invalid sorting field.");
        }

        // Preserve the original default history ordering
        var sortDescending =
            string.IsNullOrWhiteSpace(request.SortBy)
                ? true
                : request.SortDescending;

        // Base query: historical records only
        var query = _context.RentalItems
            .AsNoTracking()
            .Where(ri =>
                ri.EquipmentUnitId == id &&
                (
                    ri.Status == RentalItemStatus.Returned ||
                    ri.Status == RentalItemStatus.Cancelled
                )
            );

        // Count matching records before pagination
        var totalCount = await query.CountAsync();

        var totalPages = (int)Math.Ceiling(
            totalCount / (double)request.PageSize
        );

        // Keep requested page within the valid range
        var page = Math.Min(
            request.Page,
            Math.Max(1, totalPages)
        );

        // Sort matching records before pagination
        IOrderedQueryable<RentalItem> sortedQuery =
            sortBy switch
            {
                "rentalid" => sortDescending
                    ? query.OrderByDescending(ri => ri.RentalId)
                    : query.OrderBy(ri => ri.RentalId),

                "customername" => sortDescending
                    ? query.OrderByDescending(ri =>
                        ri.Rental!.Customer!.FirstName + " " +
                        ri.Rental.Customer.LastName)
                    : query.OrderBy(ri =>
                        ri.Rental!.Customer!.FirstName + " " +
                        ri.Rental.Customer.LastName),

                "startdate" => sortDescending
                    ? query.OrderByDescending(ri => ri.StartDate)
                    : query.OrderBy(ri => ri.StartDate),

                "checkoutdate" => sortDescending
                    ? query
                        .OrderBy(ri => ri.CheckoutDate == null)
                        .ThenByDescending(ri => ri.CheckoutDate)
                    : query
                        .OrderBy(ri => ri.CheckoutDate == null)
                        .ThenBy(ri => ri.CheckoutDate),

                "status" => sortDescending
                    ? query.OrderByDescending(ri =>
                        ri.Status == RentalItemStatus.Returned
                            ? 0 : 1)
                    : query.OrderBy(ri =>
                        ri.Status == RentalItemStatus.Returned
                            ? 0 : 1),

                "returncondition" => sortDescending
                    ? query
                        .OrderBy(ri => ri.ReturnCondition == null)
                        .ThenByDescending(ri =>
                            ri.ReturnCondition ==
                                EquipmentCondition.Excellent ? 0 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Good ? 1 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Fair ? 2 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Poor ? 3 : 4)
                    : query
                        .OrderBy(ri => ri.ReturnCondition == null)
                        .ThenBy(ri =>
                            ri.ReturnCondition ==
                                EquipmentCondition.Excellent ? 0 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Good ? 1 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Fair ? 2 :
                            ri.ReturnCondition ==
                                EquipmentCondition.Poor ? 3 : 4),

                _ => sortDescending
                    ? query.OrderByDescending(ri =>
                        ri.ReturnDate ?? ri.StartDate)
                    : query.OrderBy(ri =>
                        ri.ReturnDate ?? ri.StartDate)
            };

        // Apply pagination
        var history = await sortedQuery
            .ThenByDescending(ri => ri.Id)
            .Skip((page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(ri => new
            {
                ri.Id,
                ri.RentalId,
                ri.EquipmentUnitId,

                CustomerName =
                    ri.Rental!.Customer!.FirstName + " " +
                    ri.Rental.Customer.LastName,

                ri.StartDate,
                ri.DueDate,
                ri.CheckoutDate,
                ri.ReturnDate,
                ri.Status,
                ri.CheckoutCondition,
                ri.ReturnCondition,
                ri.ReturnNotes
            })
            .ToListAsync();

        return Ok(new PaginatedResponse<object>
        {
            Items = history.Cast<object>().ToList(),
            Page = page,
            PageSize = request.PageSize,
            TotalCount = totalCount
        });
    }
}