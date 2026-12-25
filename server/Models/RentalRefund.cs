using server.Enums;

namespace server.Models;

public class RentalRefund
{
    public int Id { get; set; }

    public int RentalPaymentId { get; set; }
    public RentalPayment? RentalPayment { get; set; }

    // Refund information
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public string Reason { get; set; } = string.Empty;

    // Timestamps
    public DateTime RefundedAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}