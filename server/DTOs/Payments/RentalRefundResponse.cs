using server.Enums;

namespace server.DTOs.Payments;

public class RentalRefundResponse
{
    public int Id { get; set; }

    public int RentalPaymentId { get; set; }

    public decimal Amount { get; set; }

    public PaymentMethod Method { get; set; }

    public string Reason { get; set; } = string.Empty;

    public DateTime RefundedAt { get; set; }

    public DateTime CreatedAt { get; set; }
}