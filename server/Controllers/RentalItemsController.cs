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
public class RentalItemsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;

    public RentalItemsController(
        AppDbContext context,
        TransactionService transactionService)
    {
        _context = context;
        _transactionService = transactionService;
    }

    // GET: api/RentalItems
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetRentalItems()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var rentalItems = await _context.RentalItems
            .Select(ri => new
            {
                ri.Id,
                ri.RentalId,
                ri.EquipmentUnitId,
                EquipmentId = ri.EquipmentUnit!.EquipmentId,
                EquipmentName = ri.EquipmentUnit.Equipment!.Name,
                ri.EquipmentUnit.AssetTag,
                ri.StartDate,
                ri.DueDate,
                ri.CheckoutDate,
                ri.ReturnDate,
                ri.DailyPrice,
                ri.Status,
                IsOverdue =
                    ri.Status == RentalItemStatus.Active &&
                    today > ri.DueDate,
                ri.CheckoutCondition,
                ri.ReturnCondition,
                ri.ReturnNotes,
                TotalCost =
                    ri.Status == RentalItemStatus.Cancelled
                        ? 0
                        : (ri.DueDate.DayNumber -
                           ri.StartDate.DayNumber + 1)
                           * ri.DailyPrice
            })
            .ToListAsync();

        return Ok(rentalItems);
    }

    // POST: api/RentalItems
    // POST: api/RentalItems
    [HttpPost]
    public async Task<IActionResult> CreateRentalItem(
        RentalItemRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rental = await _context.Rentals
                .FindAsync(request.RentalId);

            if (rental == null)
            {
                return BadRequest("Rental does not exist.");
            }

            if (rental.Status == "Completed" ||
                rental.Status == "Cancelled")
            {
                return Conflict("This rental is closed.");
            }

            var unit = await _context.EquipmentUnits
                .Include(u => u.Equipment)
                .FirstOrDefaultAsync(
                    u => u.Id == request.EquipmentUnitId
                );

            if (unit == null)
            {
                return BadRequest(
                    "Equipment unit does not exist."
                );
            }

            if (unit.Equipment?.IsActive != true)
            {
                return Conflict("Equipment is inactive.");
            }

            if (unit.Status == EquipmentUnitStatus.Maintenance ||
                unit.Status == EquipmentUnitStatus.Retired)
            {
                return Conflict(
                    "Equipment unit is unavailable."
                );
            }

            if (unit.Condition == EquipmentCondition.Poor ||
                unit.Condition == EquipmentCondition.Damaged)
            {
                return Conflict(
                    "Equipment requires maintenance."
                );
            }

            if (request.StartDate == null ||
                request.DueDate == null)
            {
                return BadRequest(
                    "Rental dates are required."
                );
            }

            var startDate = request.StartDate.Value;
            var dueDate = request.DueDate.Value;
            var today = DateOnly.FromDateTime(DateTime.Today);

            if (startDate > dueDate)
            {
                return BadRequest(
                    "Start date must be before or equal to the due date."
                );
            }

            if (startDate < today)
            {
                return BadRequest(
                    "Start date cannot be in the past."
                );
            }

            var hasConflict = await _context.RentalItems
                .AnyAsync(ri =>
                    ri.EquipmentUnitId == request.EquipmentUnitId &&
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
                );

            if (hasConflict)
            {
                return Conflict(
                    "This unit is unavailable for the requested dates."
                );
            }

            var rentalItem = new RentalItem
            {
                RentalId = request.RentalId,
                EquipmentUnitId = request.EquipmentUnitId,
                StartDate = startDate,
                DueDate = dueDate,
                DailyPrice = unit.Equipment!.DailyPrice,
                Status = RentalItemStatus.Reserved
            };

            rental.Status = "Active";

            _context.RentalItems.Add(rentalItem);

            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                rentalItem.Id,
                rentalItem.RentalId,
                rentalItem.EquipmentUnitId,
                unit.AssetTag,
                rentalItem.StartDate,
                rentalItem.DueDate,
                rentalItem.DailyPrice,
                rentalItem.Status
            });
        });
    }

    // PUT: api/RentalItems/1/checkout
    [HttpPut("{id}/checkout")]
    public async Task<IActionResult> CheckoutRentalItem(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {

            var rentalItem = await _context.RentalItems
                .Include(ri => ri.EquipmentUnit)
                    .ThenInclude(u => u!.Equipment)
                .FirstOrDefaultAsync(ri => ri.Id == id);

            if (rentalItem == null)
            {
                return NotFound();
            }

            if (rentalItem.Status != RentalItemStatus.Reserved)
            {
                return Conflict(
                    "Only reserved items can be checked out."
                );
            }

            var unit = rentalItem.EquipmentUnit;

            if (unit == null ||
                unit.Status != EquipmentUnitStatus.Available ||
                unit.Equipment?.IsActive != true)
            {
                return Conflict(
                    "Equipment unit is not available for checkout."
                );
            }

            if (unit.Condition == EquipmentCondition.Poor ||
                unit.Condition == EquipmentCondition.Damaged)
            {
                return Conflict("Equipment requires maintenance.");
            }

            var today = DateOnly.FromDateTime(DateTime.Today);

            if (today < rentalItem.StartDate ||
                today > rentalItem.DueDate)
            {
                return BadRequest(
                    "Checkout must occur within the reserved dates."
                );
            }

            rentalItem.CheckoutDate = today;
            rentalItem.CheckoutCondition = unit.Condition;
            rentalItem.Status = RentalItemStatus.Active;

            unit.Status = EquipmentUnitStatus.Rented;
            unit.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // PUT: api/RentalItems/1/return
    [HttpPut("{id}/return")]
    public async Task<IActionResult> ReturnRentalItem(
        int id,
        RentalItemReturnRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rentalItem = await _context.RentalItems
                .Include(ri => ri.Rental)
                .Include(ri => ri.EquipmentUnit)
                .FirstOrDefaultAsync(ri => ri.Id == id);

            if (rentalItem == null)
            {
                return NotFound();
            }

            if (rentalItem.Status != RentalItemStatus.Active)
            {
                return Conflict(
                    "Only checked-out items can be returned."
                );
            }

            if (request.ReturnCondition == null ||
                !Enum.IsDefined(request.ReturnCondition.Value))
            {
                return BadRequest("Invalid return condition.");
            }

            var unit = rentalItem.EquipmentUnit;

            if (unit == null)
            {
                return Conflict("Equipment unit does not exist.");
            }

            rentalItem.ReturnDate =
                DateOnly.FromDateTime(DateTime.Today);

            rentalItem.ReturnCondition =
                request.ReturnCondition.Value;

            rentalItem.ReturnNotes = request.ReturnNotes?.Trim();
            rentalItem.Status = RentalItemStatus.Returned;

            unit.Condition = request.ReturnCondition.Value;

            unit.Status =
                unit.Condition == EquipmentCondition.Poor ||
                unit.Condition == EquipmentCondition.Damaged
                    ? EquipmentUnitStatus.Maintenance
                    : EquipmentUnitStatus.Available;

            unit.UpdatedAt = DateTime.UtcNow;

            await UpdateRentalStatus(rentalItem.RentalId);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // PUT: api/RentalItems/1/cancel
    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> CancelRentalItem(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rentalItem = await _context.RentalItems
                .FirstOrDefaultAsync(ri => ri.Id == id);

            if (rentalItem == null)
            {
                return NotFound();
            }

            if (rentalItem.Status != RentalItemStatus.Reserved)
            {
                return Conflict(
                    "Only reserved items can be cancelled."
                );
            }

            rentalItem.Status = RentalItemStatus.Cancelled;

            await UpdateRentalStatus(rentalItem.RentalId);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // Update the overall rental status
    private async Task UpdateRentalStatus(int rentalId)
    {
        var rental = await _context.Rentals
            .FindAsync(rentalId);

        if (rental == null)
        {
            return;
        }

        var items = await _context.RentalItems
            .Where(ri => ri.RentalId == rentalId)
            .ToListAsync();

        if (items.Count == 0)
        {
            return;
        }

        if (items.All(
            ri => ri.Status == RentalItemStatus.Cancelled))
        {
            rental.Status = "Cancelled";
        }
        else if (items.All(ri =>
            ri.Status == RentalItemStatus.Returned ||
            ri.Status == RentalItemStatus.Cancelled))
        {
            rental.Status = "Completed";
        }
        else
        {
            rental.Status = "Active";
        }
    }
}