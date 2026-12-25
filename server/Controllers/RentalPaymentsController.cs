using Microsoft.AspNetCore.Mvc;
using server.DTOs.Payments;
using server.Services;

namespace server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RentalPaymentsController
        : RentalControllerBase
    {
        private readonly RentalService _rentalService;

        public RentalPaymentsController(
            RentalService rentalService)
        {
            _rentalService = rentalService;
        }

        // Record a refund against an existing payment
        [HttpPost("{paymentId:int}/refunds")]
        public async Task<IActionResult> RecordRefund(
            int paymentId,
            [FromBody] RentalRefundRequest request)
        {
            var result =
                await _rentalService.RecordRefundAsync(
                    paymentId,
                    request
                );

            return HandleResult(result);
        }
    }
}