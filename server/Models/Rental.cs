using server.Enums;

namespace server.Models;

public class Rental
{
    public int Id { get; set; }

    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public RentalStatus Status { get; set; } = RentalStatus.Active;

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    public ICollection<RentalItem> RentalItems { get; set; }
        = new List<RentalItem>();

    public ICollection<RentalPayment> Payments { get; set; }
        = new List<RentalPayment>();
}