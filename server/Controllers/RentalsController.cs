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
public class RentalsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;

    public RentalsController(
        AppDbContext context,
        TransactionService transactionService)
    {
        _context = context;
        _transactionService = transactionService;
    }

    // GET: api/Rentals
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetRentals()
    {
        var rentals = await _context.Rentals
            .Select(r => new
            {
                r.Id,
                r.CustomerId,
                CustomerName =
                    r.Customer!.FirstName + " " +
                    r.Customer.LastName,
                r.Status,

                TotalItems = r.RentalItems.Count(
                    ri => ri.Status != RentalItemStatus.Cancelled
                ),

                ReservedItems = r.RentalItems.Count(
                    ri => ri.Status == RentalItemStatus.Reserved
                ),

                ActiveItems = r.RentalItems.Count(
                    ri => ri.Status == RentalItemStatus.Active
                ),

                ReturnedItems = r.RentalItems.Count(
                    ri => ri.Status == RentalItemStatus.Returned
                ),

                CancelledItems = r.RentalItems.Count(
                    ri => ri.Status == RentalItemStatus.Cancelled
                )
            })
            .ToListAsync();

        return Ok(rentals);
    }

    // GET: api/Rentals/1
    [HttpGet("{id}")]
    public async Task<ActionResult<object>> GetRentalById(int id)
    {
        var rental = await _context.Rentals
            .Where(r => r.Id == id)
            .Select(r => new
            {
                r.Id,
                r.CustomerId,
                CustomerName =
                    r.Customer!.FirstName + " " +
                    r.Customer.LastName,
                r.Status,

                RentalItems = r.RentalItems.Select(ri => new
                {
                    ri.Id,
                    ri.EquipmentUnitId,
                    ri.EquipmentUnit!.AssetTag,
                    EquipmentName =
                        ri.EquipmentUnit.Equipment!.Name,
                    ri.StartDate,
                    ri.DueDate,
                    ri.CheckoutDate,
                    ri.ReturnDate,
                    ri.DailyPrice,
                    ri.Status,
                    ri.CheckoutCondition,
                    ri.ReturnCondition,
                    ri.ReturnNotes
                })
            })
            .FirstOrDefaultAsync();

        if (rental == null)
        {
            return NotFound();
        }

        return Ok(rental);
    }

    // GET: api/Rentals/1/total
    [HttpGet("{id}/total")]
    public async Task<ActionResult<object>> GetRentalTotal(int id)
    {
        var rental = await _context.Rentals
            .Include(r => r.RentalItems)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (rental == null)
        {
            return NotFound();
        }

        decimal total = rental.RentalItems
            .Where(item =>
                item.Status != RentalItemStatus.Cancelled
            )
            .Sum(item =>
                (item.DueDate.DayNumber -
                 item.StartDate.DayNumber + 1)
                * item.DailyPrice
            );

        return Ok(new
        {
            rentalId = rental.Id,
            totalCost = total
        });
    }

    // POST: api/Rentals
    [HttpPost]
    public async Task<IActionResult> CreateRental(
        RentalRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var customer = await _context.Customers
                .FirstOrDefaultAsync(
                    c => c.Id == request.CustomerId
                );

            if (customer == null)
            {
                return BadRequest(
                    "The selected customer does not exist."
                );
            }

            if (!customer.IsActive)
            {
                return Conflict(
                    "Inactive customers cannot be assigned to rentals."
                );
            }

            var existingActiveRental = await _context.Rentals
                .FirstOrDefaultAsync(r =>
                    r.CustomerId == request.CustomerId &&
                    r.Status == "Active"
                );

            if (existingActiveRental != null)
            {
                return Conflict(
                    $"This customer already has an active rental " +
                    $"(Rental #{existingActiveRental.Id})."
                );
            }

            var rental = new Rental
            {
                CustomerId = request.CustomerId,
                Status = "Active"
            };

            _context.Rentals.Add(rental);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetRentalById),
                new { id = rental.Id },
                new
                {
                    rental.Id,
                    rental.CustomerId,
                    rental.Status
                }
            );
        });
    }

    // PUT: api/Rentals/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateRental(
        int id,
        RentalRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rental = await _context.Rentals
                .Include(r => r.RentalItems)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (rental == null)
            {
                return NotFound();
            }

            if (rental.Status != "Active")
            {
                return Conflict(
                    "Closed rentals cannot be modified."
                );
            }

            if (rental.RentalItems.Any())
            {
                return Conflict(
                    "The customer cannot be changed after rental items have been added."
                );
            }

            var customer = await _context.Customers
                .FirstOrDefaultAsync(
                    c => c.Id == request.CustomerId
                );

            if (customer == null)
            {
                return BadRequest(
                    "The selected customer does not exist."
                );
            }

            if (!customer.IsActive)
            {
                return Conflict(
                    "Inactive customers cannot be assigned to rentals."
                );
            }

            var otherActiveRental = await _context.Rentals
                .AnyAsync(r =>
                    r.CustomerId == request.CustomerId &&
                    r.Status == "Active" &&
                    r.Id != id
                );

            if (otherActiveRental)
            {
                return Conflict(
                    "This customer already has another active rental."
                );
            }

            rental.CustomerId = request.CustomerId;

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // PUT: api/Rentals/1/cancel
    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> CancelRental(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rental = await _context.Rentals
                .Include(r => r.RentalItems)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (rental == null)
            {
                return NotFound();
            }

            if (rental.Status != "Active")
            {
                return Conflict(
                    "Only active rentals can be cancelled."
                );
            }

            if (rental.RentalItems.Any(ri =>
                ri.Status == RentalItemStatus.Active ||
                ri.Status == RentalItemStatus.Returned))
            {
                return Conflict(
                    "Rentals containing checked-out or returned equipment cannot be cancelled."
                );
            }

            foreach (var item in rental.RentalItems)
            {
                if (item.Status == RentalItemStatus.Reserved)
                {
                    item.Status = RentalItemStatus.Cancelled;
                }
            }

            rental.Status = "Cancelled";

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // DELETE: api/Rentals/1
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRental(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(async () =>
        {
            var rental = await _context.Rentals
                .Include(r => r.RentalItems)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (rental == null)
            {
                return NotFound();
            }

            if (rental.RentalItems.Any())
            {
                return Conflict(
                    "Rentals containing rental items cannot be deleted. Rental history must be preserved."
                );
            }

            _context.Rentals.Remove(rental);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }
}