
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Data;
using server.Models;
using server.DTOs;
using server.Enums;
using server.Services;
using server.Helpers;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;

    public CustomersController(
        AppDbContext context,
        TransactionService transactionService)
    {
        _context = context;
        _transactionService = transactionService;
    }

    // GET: api/Customers
    [HttpGet]
    public async Task<IActionResult> GetCustomers()
    {
        var customers = await _context.Customers
            .AsNoTracking()
            .OrderBy(c => c.FirstName)
            .ThenBy(c => c.LastName)
            .ThenBy(c => c.Id)
            .Select(c => new
            {
                c.Id,
                CustomerCode = $"CUS-{c.Id:D4}",
                c.FirstName,
                c.LastName,
                FullName = c.FirstName + " " + c.LastName,
                c.Email,
                c.Phone,
                c.IsActive,

                TotalRentals = c.Rentals.Count(),

                HasActiveRental = c.Rentals.Any(r =>
                    r.Status == "Active"),

                c.CreatedAt,
                c.UpdatedAt
            })
            .ToListAsync();

        return Ok(customers);
    }

    // GET: api/Customers/statistics
    [HttpGet("statistics")]
    public async Task<IActionResult> GetCustomerStatistics()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var statistics = await _context.Customers
            .AsNoTracking()
            .GroupBy(c => 1)
            .Select(g => new
            {
                TotalCustomers = g.Count(),

                ActiveCustomers = g.Count(c =>
                    c.IsActive),

                CustomersWithActiveRentals = g.Count(c =>
                    c.Rentals.Any(r =>
                        r.Status == "Active")),

                CustomersBorrowing = g.Count(c =>
                    c.Rentals.Any(r =>
                        r.RentalItems.Any(ri =>
                            ri.Status == RentalItemStatus.Active))),

                CustomersWithReservations = g.Count(c =>
                    c.Rentals.Any(r =>
                        r.RentalItems.Any(ri =>
                            ri.Status == RentalItemStatus.Reserved))),

                CustomersWithOverdueRentals = g.Count(c =>
                    c.Rentals.Any(r =>
                        r.RentalItems.Any(ri =>
                            ri.Status == RentalItemStatus.Active &&
                            ri.DueDate < today)))
            })
            .FirstOrDefaultAsync();

        return Ok(statistics ?? new
        {
            TotalCustomers = 0,
            ActiveCustomers = 0,
            CustomersWithActiveRentals = 0,
            CustomersBorrowing = 0,
            CustomersWithReservations = 0,
            CustomersWithOverdueRentals = 0
        });
    }

    // GET: api/Customers/paged
    [HttpGet("paged")]
    public async Task<IActionResult> GetPagedCustomers(
        [FromQuery] CustomerQuery request)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        // Default sorting: most important rental activity first.
        var sortBy = string.IsNullOrWhiteSpace(request.SortBy)
            ? "rentalactivity"
            : request.SortBy.Trim().ToLowerInvariant();

        var sortDescending =
            string.IsNullOrWhiteSpace(request.SortBy)
                ? true
                : request.SortDescending;

        // Validate sorting field.
        if (sortBy is not (
            "name" or
            "customercode" or
            "totalrentals" or
            "hasactiverental" or
            "rentalactivity" or
            "status" or
            "createdat"))
        {
            return BadRequest("Invalid sorting field.");
        }

        // Validate rental activity enum.
        if (request.RentalActivity.HasValue &&
            !Enum.IsDefined(request.RentalActivity.Value))
        {
            return BadRequest("Invalid rental activity.");
        }

        var query = _context.Customers
            .AsNoTracking()
            .AsQueryable();

        // Search.
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();

            var escapedSearch = search
                .Replace("\\", "\\\\")
                .Replace("%", "\\%")
                .Replace("_", "\\_");

            var pattern = $"%{escapedSearch}%";

            // Support searching formatted phone numbers.
            var phoneDigits = new string(
                search.Where(c => c >= '0' && c <= '9')
                    .ToArray()
            );

            var isPhoneSearch =
                phoneDigits.Length > 0 &&
                search.All(c =>
                    (c >= '0' && c <= '9') ||
                    char.IsWhiteSpace(c) ||
                    c == '+' ||
                    c == '-' ||
                    c == '(' ||
                    c == ')' ||
                    c == '.');

            var phonePattern = $"%{phoneDigits}%";

            query = query.Where(c =>
                EF.Functions.ILike(
                    c.FirstName + " " + c.LastName,
                    pattern,
                    "\\") ||

                EF.Functions.ILike(
                    EF.Functions.Collate(c.Email ?? "", "C"),
                    pattern,
                    "\\") ||

                EF.Functions.ILike(
                    c.Phone ?? "",
                    pattern,
                    "\\") ||

                EF.Functions.ILike(
                    "CUS-" + c.Id.ToString().PadLeft(4, '0'),
                    pattern,
                    "\\") ||

                (isPhoneSearch &&
                    EF.Functions.ILike(
                        c.Phone ?? "",
                        phonePattern,
                        "\\"))
            );
        }

        // Customer eligibility filter.
        if (request.IsActive.HasValue)
        {
            query = query.Where(c =>
                c.IsActive == request.IsActive.Value);
        }

        // Calculate rental activity information.
        var activityQuery = query
            .Select(c => new
            {
                c.Id,
                c.FirstName,
                c.LastName,
                c.Email,
                c.Phone,
                c.IsActive,
                c.CreatedAt,
                c.UpdatedAt,

                TotalRentals = c.Rentals.Count(),

                HasActiveRental = c.Rentals.Any(r =>
                    r.Status == "Active"),

                HasBorrowedEquipment = c.Rentals.Any(r =>
                    r.RentalItems.Any(ri =>
                        ri.Status == RentalItemStatus.Active)),

                HasReservedEquipment = c.Rentals.Any(r =>
                    r.RentalItems.Any(ri =>
                        ri.Status == RentalItemStatus.Reserved)),

                HasOverdueRental = c.Rentals.Any(r =>
                    r.RentalItems.Any(ri =>
                        ri.Status == RentalItemStatus.Active &&
                        ri.DueDate < today))
            })
            .Select(c => new
            {
                c.Id,
                c.FirstName,
                c.LastName,
                c.Email,
                c.Phone,
                c.IsActive,
                c.CreatedAt,
                c.UpdatedAt,
                c.TotalRentals,
                c.HasActiveRental,
                c.HasBorrowedEquipment,
                c.HasReservedEquipment,
                c.HasOverdueRental,

                RentalActivity =
                    c.HasOverdueRental
                        ? CustomerRentalActivity.Overdue
                        : c.HasBorrowedEquipment
                            ? CustomerRentalActivity.Borrowing
                            : c.HasReservedEquipment
                                ? CustomerRentalActivity.Reserved
                                : CustomerRentalActivity.None
            });

        // Legacy open rental filter.
        if (request.HasActiveRental.HasValue)
        {
            activityQuery = activityQuery.Where(c =>
                c.HasActiveRental ==
                    request.HasActiveRental.Value);
        }

        // Legacy overdue rental filter.
        if (request.HasOverdueRental.HasValue)
        {
            activityQuery = activityQuery.Where(c =>
                c.HasOverdueRental ==
                    request.HasOverdueRental.Value);
        }

        // Rental activity filter.
        if (request.RentalActivity.HasValue)
        {
            activityQuery = activityQuery.Where(c =>
                c.RentalActivity ==
                    request.RentalActivity.Value);
        }

        // Count matching customers.
        var totalCount = await activityQuery.CountAsync();

        var totalPages = (int)Math.Ceiling(
            totalCount / (double)request.PageSize
        );

        var page = Math.Min(
            request.Page,
            Math.Max(1, totalPages)
        );

        // Apply sorting.
        var sortedQuery = sortBy switch
        {
            "customercode" => sortDescending
                ? activityQuery.OrderByDescending(c => c.Id)
                : activityQuery.OrderBy(c => c.Id),

            "totalrentals" => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.TotalRentals)
                : activityQuery.OrderBy(c =>
                    c.TotalRentals),

            "hasactiverental" => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.HasActiveRental)
                : activityQuery.OrderBy(c =>
                    c.HasActiveRental),

            "rentalactivity" => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.RentalActivity)
                : activityQuery.OrderBy(c =>
                    c.RentalActivity),

            "status" => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.IsActive)
                : activityQuery.OrderBy(c =>
                    c.IsActive),

            "createdat" => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.CreatedAt)
                : activityQuery.OrderBy(c =>
                    c.CreatedAt),

            _ => sortDescending
                ? activityQuery.OrderByDescending(c =>
                    c.FirstName)
                    .ThenByDescending(c => c.LastName)
                : activityQuery.OrderBy(c =>
                    c.FirstName)
                    .ThenBy(c => c.LastName)
        };

        // Consistent secondary sorting and pagination.
        var customers = await sortedQuery
            .ThenBy(c => c.FirstName)
            .ThenBy(c => c.LastName)
            .ThenBy(c => c.Id)
            .Skip((page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync();

        // Format the response after database pagination.
        var items = customers.Select(c => new
        {
            c.Id,
            CustomerCode = $"CUS-{c.Id:D4}",
            c.FirstName,
            c.LastName,
            FullName = c.FirstName + " " + c.LastName,
            c.Email,
            c.Phone,
            c.IsActive,

            c.TotalRentals,
            c.HasActiveRental,
            c.HasBorrowedEquipment,
            c.HasReservedEquipment,
            c.HasOverdueRental,

            RentalActivity = c.RentalActivity.ToString(),

            c.CreatedAt,
            c.UpdatedAt
        });

        return Ok(new PaginatedResponse<object>
        {
            Items = items.Cast<object>().ToList(),
            Page = page,
            PageSize = request.PageSize,
            TotalCount = totalCount
        });
    }


    // GET: api/Customers/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetCustomerById(int id)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var customer = await _context.Customers
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new
            {
                c.Id,
                c.FirstName,
                c.LastName,
                c.Email,
                c.Phone,
                c.Notes,
                c.IsActive,

                TotalRentals = c.Rentals.Count(),

                HasActiveRental = c.Rentals.Any(r =>
                    r.Status == "Active"),

                ActiveRentalId = c.Rentals
                    .Where(r => r.Status == "Active")
                    .Select(r => (int?)r.Id)
                    .FirstOrDefault(),

                ReservedItems = c.Rentals
                    .SelectMany(r => r.RentalItems)
                    .Count(ri =>
                        ri.Status == RentalItemStatus.Reserved),

                ActiveItems = c.Rentals
                    .SelectMany(r => r.RentalItems)
                    .Count(ri =>
                        ri.Status == RentalItemStatus.Active),

                OverdueItems = c.Rentals
                    .SelectMany(r => r.RentalItems)
                    .Count(ri =>
                        ri.Status == RentalItemStatus.Active &&
                        ri.DueDate < today),

                c.CreatedAt,
                c.UpdatedAt
            })
            .FirstOrDefaultAsync();

        if (customer == null)
        {
            return NotFound("Customer not found.");
        }

        var rentalActivity =
            customer.OverdueItems > 0
                ? CustomerRentalActivity.Overdue
                : customer.ActiveItems > 0
                    ? CustomerRentalActivity.Borrowing
                    : customer.ReservedItems > 0
                        ? CustomerRentalActivity.Reserved
                        : CustomerRentalActivity.None;

        return Ok(new
        {
            customer.Id,
            CustomerCode = $"CUS-{customer.Id:D4}",
            customer.FirstName,
            customer.LastName,
            FullName = customer.FirstName + " " + customer.LastName,
            customer.Email,
            customer.Phone,
            customer.Notes,
            customer.IsActive,

            customer.TotalRentals,
            customer.HasActiveRental,
            customer.ActiveRentalId,

            customer.ReservedItems,
            customer.ActiveItems,
            customer.OverdueItems,

            HasReservedEquipment = customer.ReservedItems > 0,
            HasBorrowedEquipment = customer.ActiveItems > 0,
            HasOverdueRental = customer.OverdueItems > 0,

            RentalActivity = rentalActivity.ToString(),

            customer.CreatedAt,
            customer.UpdatedAt
        });
    }

    // POST: api/Customers
    [HttpPost]
    public async Task<IActionResult> CreateCustomer(
        CustomerRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
        {
            var email = string.IsNullOrWhiteSpace(request.Email)
                ? null
                : request.Email.Trim().ToLowerInvariant();

            if (!PhoneNumberHelper.TryNormalize(
                request.Phone, out var phone))
            {
                return BadRequest("Invalid phone number.");
            }

            if (email != null)
            {
                var emailExists = await _context.Customers
                    .AnyAsync(c => c.Email == email);

                if (emailExists)
                {
                    return Conflict(
                        "A customer with this email already exists."
                    );
                }
            }

            if (phone != null)
            {
                var phoneExists = await _context.Customers
                    .AnyAsync(c => c.Phone == phone);

                if (phoneExists)
                {
                    return Conflict(
                        "A customer with this phone number already exists."
                    );
                }
            }

            var now = DateTime.UtcNow;

            var customer = new Customer
            {
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = email,
                Phone = phone,

                Notes = string.IsNullOrWhiteSpace(request.Notes)
                    ? null
                    : request.Notes.Trim(),

                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now
            };

            _context.Customers.Add(customer);

            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetCustomerById),
                new { id = customer.Id },
                new
                {
                    customer.Id,
                    CustomerCode = $"CUS-{customer.Id:D4}",
                    customer.FirstName,
                    customer.LastName,
                    customer.Email,
                    customer.Phone,
                    customer.Notes,
                    customer.IsActive,
                    customer.CreatedAt,
                    customer.UpdatedAt
                }
            );
        });
    }

    // PUT: api/Customers/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCustomer(
        int id,
        CustomerRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
        {
            var customer = await _context.Customers
                .FindAsync(id);

            if (customer == null)
            {
                return NotFound("Customer not found.");
            }

            var email = string.IsNullOrWhiteSpace(request.Email)
                ? null
                : request.Email.Trim().ToLowerInvariant();

            if (!PhoneNumberHelper.TryNormalize(
                request.Phone, out var phone))
            {
                return BadRequest("Invalid phone number.");
            }

            if (email != null)
            {
                var emailExists = await _context.Customers
                    .AnyAsync(c =>
                        c.Email == email &&
                        c.Id != id
                    );

                if (emailExists)
                {
                    return Conflict(
                        "Another customer already uses this email."
                    );
                }
            }

            if (phone != null)
            {
                var phoneExists = await _context.Customers
                    .AnyAsync(c =>
                        c.Phone == phone &&
                        c.Id != id
                    );

                if (phoneExists)
                {
                    return Conflict(
                        "Another customer already uses this phone number."
                    );
                }
            }

            customer.FirstName = request.FirstName.Trim();
            customer.LastName = request.LastName.Trim();
            customer.Email = email;
            customer.Phone = phone;

            customer.Notes =
                string.IsNullOrWhiteSpace(request.Notes)
                    ? null
                    : request.Notes.Trim();

            customer.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // PATCH: api/Customers/1/status
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateCustomerStatus(
        int id,
        CustomerStatusRequest request)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
        {
            var customer = await _context.Customers
                .FindAsync(id);

            if (customer == null)
            {
                return NotFound("Customer not found.");
            }

            if (!request.IsActive.HasValue)
            {
                return BadRequest(
                    "Customer status is required."
                );
            }

            bool isActive = request.IsActive.Value;

            if (customer.IsActive == isActive)
            {
                return NoContent();
            }

            if (!isActive)
            {
                var hasActiveRental = await _context.Rentals
                    .AnyAsync(r =>
                        r.CustomerId == id &&
                        r.Status == "Active"
                    );

                if (hasActiveRental)
                {
                    return Conflict(
                        "This customer has an open rental " +
                        "and cannot be deactivated."
                    );
                }
            }

            customer.IsActive = isActive;
            customer.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }

    // DELETE: api/Customers/1
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCustomer(int id)
    {
        return await _transactionService.ExecuteAsync<IActionResult>(
            async () =>
        {
            var customer = await _context.Customers
                .FindAsync(id);

            if (customer == null)
            {
                return NotFound("Customer not found.");
            }

            var hasRentalHistory = await _context.Rentals
                .AnyAsync(r => r.CustomerId == id);

            if (hasRentalHistory)
            {
                return Conflict(
                    "This customer has rental history " +
                    "and cannot be deleted. " +
                    "Deactivate the customer instead."
                );
            }

            _context.Customers.Remove(customer);

            await _context.SaveChangesAsync();

            return NoContent();
        });
    }
}
