using server.Enums;

namespace server.DTOs.Payments;

public class RentalPaymentResponse
{
    public int Id { get; set; }

    public int RentalId { get; set; }

    public decimal Amount { get; set; }

    public PaymentMethod Method { get; set; }

    public string? Notes { get; set; }

    public DateTime PaidAt { get; set; }

    public DateTime CreatedAt { get; set; }

    // Refund summary
    public decimal TotalRefunded { get; set; }

    public decimal RemainingRefundableAmount { get; set; }

    // Refund history
    public List<RentalRefundResponse> Refunds { get; set; } = new();
}