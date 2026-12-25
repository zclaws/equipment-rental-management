using Microsoft.AspNetCore.Mvc;
using server.DTOs.Rentals;
using server.Services;

namespace server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RentalItemsController : RentalControllerBase
{
    private readonly RentalService _rentalService;

    public RentalItemsController(
        RentalService rentalService)
    {
        _rentalService = rentalService;
    }

    // GET: api/RentalItems
    // Retrieve all rental items
    [HttpGet]
    public async Task<IActionResult> GetRentalItems()
    {
        var response =
            await _rentalService
                .GetRentalItemsAsync();

        return Ok(response);
    }

    // GET: api/RentalItems/5
    // Retrieve an individual rental item
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetRentalItem(
        int id)
    {
        var result =
            await _rentalService
                .GetRentalItemAsync(id);

        return HandleResult(result);
    }

    // GET: api/RentalItems/5/extensions
    // Retrieve the extension history of an item
    [HttpGet("{id:int}/extensions")]
    public async Task<IActionResult> GetExtensions(
        int id)
    {
        var result =
            await _rentalService
                .GetRentalItemExtensionsAsync(id);

        return HandleResult(result);
    }

    // POST: api/RentalItems/batch
    // Add multiple items to an existing rental
    [HttpPost("batch")]
    public async Task<IActionResult> AddRentalItems(
        [FromBody] RentalItemsAddRequest request)
    {
        var result =
            await _rentalService
                .AddRentalItemsAsync(request);

        if (!result.IsSuccess)
        {
            return HandleFailure(result);
        }

        return StatusCode(
            StatusCodes.Status201Created,
            result.Data
        );
    }

    // PUT: api/RentalItems/batch/checkout
    // Check out multiple rental items atomically
    [HttpPut("batch/checkout")]
    public async Task<IActionResult> CheckoutRentalItems(
        [FromBody] RentalCheckoutRequest request)
    {
        var result =
            await _rentalService
                .CheckoutRentalItemsAsync(request);

        return HandleResult(result);
    }

    // Return multiple rental items
    [HttpPut("batch/return")]
    public async Task<IActionResult> ReturnRentalItems(
        [FromBody] RentalReturnRequest request)
    {
        var result =
            await _rentalService.ReturnRentalItemsAsync(
                request
            );

        return HandleResult(result);
    }

    // Reschedule a reserved rental item
    [HttpPut("{id:int}/dates")]
    public async Task<IActionResult> RescheduleRentalItem(
        int id,
        [FromBody] RentalItemDatesRequest request)
    {
        var result =
            await _rentalService.RescheduleRentalItemAsync(
                id,
                request
            );

        return HandleResult(result);
    }

    // Replace the assigned equipment unit
    [HttpPut("{id:int}/replace")]
    public async Task<IActionResult> ReplaceRentalItem(
        int id,
        [FromBody] RentalItemReplaceRequest request)
    {
        var result =
            await _rentalService.ReplaceRentalItemAsync(
                id,
                request
            );

        return HandleResult(result);
    }

    // Extend a borrowed rental item
    [HttpPut("{id:int}/extend")]
    public async Task<IActionResult> ExtendRentalItem(
        int id,
        [FromBody] RentalItemExtendRequest request)
    {
        var result =
            await _rentalService.ExtendRentalItemAsync(
                id,
                request
            );

        return HandleResult(result);
    }

    // Cancel selected reserved rental items
    [HttpPut("batch/cancel")]
    public async Task<IActionResult> CancelRentalItems(
        [FromBody] RentalItemsCancellationRequest request)
    {
        var result =
            await _rentalService.CancelRentalItemsAsync(
                request
            );

        return HandleResult(result);
    }
}