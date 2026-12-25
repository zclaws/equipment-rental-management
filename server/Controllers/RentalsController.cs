using Microsoft.AspNetCore.Mvc;
using server.DTOs.Rentals;
using server.DTOs.Payments;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RentalsController : RentalControllerBase
{
    private readonly RentalService _rentalService;

    public RentalsController(
        RentalService rentalService)
    {
        _rentalService = rentalService;
    }

    // GET: api/Rentals
    // Retrieve paginated rentals with search and filters
    [HttpGet]
    public async Task<IActionResult> GetRentals(
        [FromQuery] RentalQuery query)
    {
        var result =
            await _rentalService.GetRentalsAsync(query);

        return HandleResult(result);
    }

    // GET: api/Rentals/statistics
    // Retrieve global rental statistics
    [HttpGet("statistics")]
    public async Task<IActionResult> GetStatistics()
    {
        var response =
            await _rentalService
                .GetRentalStatisticsAsync();

        return Ok(response);
    }

    // GET: api/Rentals/5
    // Retrieve complete rental details
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetRental(int id)
    {
        var result =
            await _rentalService
                .GetRentalDetailsAsync(id);

        return HandleResult(result);
    }

    // GET: api/Rentals/5/total
    // Retrieve the rental financial summary
    [HttpGet("{id:int}/total")]
    public async Task<IActionResult> GetRentalTotal(
        int id)
    {
        var result =
            await _rentalService
                .GetRentalFinancialSummaryAsync(id);

        return HandleResult(result);
    }

    // POST: api/Rentals
    // Create a rental and all its items atomically
    [HttpPost]
    public async Task<IActionResult> CreateRental(
        [FromBody] RentalCreateRequest request)
    {
        var result =
            await _rentalService
                .CreateRentalAsync(request);

        if (!result.IsSuccess)
        {
            return HandleFailure(result);
        }

        return CreatedAtAction(
            nameof(GetRental),
            new
            {
                id = result.Data!.RentalId
            },
            result.Data
        );
    }

    // Update parent rental notes
    [HttpPut("{id:int}/notes")]
    public async Task<IActionResult> UpdateRentalNotes(
        int id,
        [FromBody] RentalNotesRequest request)
    {
        var result =
            await _rentalService.UpdateRentalNotesAsync(
                id,
                request
            );

        return HandleResult(result);
    }

    // Cancel an entire rental
    [HttpPut("{id:int}/cancel")]
    public async Task<IActionResult> CancelRental(
        int id,
        [FromBody] RentalCancellationRequest request)
    {
        var result =
            await _rentalService.CancelRentalAsync(
                id,
                request
            );

        return HandleResult(result);
    }

    // Retrieve rental payment and refund history
    [HttpGet("{rentalId:int}/payments")]
    public async Task<IActionResult> GetRentalPayments(
        int rentalId)
    {
        var result =
            await _rentalService.GetRentalPaymentsAsync(
                rentalId
            );

        return HandleResult(result);
    }

    // Record a payment against a rental
    [HttpPost("{rentalId:int}/payments")]
    public async Task<IActionResult> RecordPayment(
        int rentalId,
        [FromBody] RentalPaymentRequest request)
    {
        var result =
            await _rentalService.RecordPaymentAsync(
                rentalId,
                request
            );

        return HandleResult(result);
    }
}