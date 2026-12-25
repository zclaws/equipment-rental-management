using server.Enums;

namespace server.Models;

public class RentalPayment
{
    public int Id { get; set; }

    public int RentalId { get; set; }
    public Rental? Rental { get; set; }

    // Payment information
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public string? Notes { get; set; }

    // Timestamps
    public DateTime PaidAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Refund history
    public ICollection<RentalRefund> Refunds { get; set; }
        = new List<RentalRefund>();
}