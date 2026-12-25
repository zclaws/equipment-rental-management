using server.Enums;

namespace server.Models;

public class RentalItem
{
    public int Id { get; set; }

    public int RentalId { get; set; }
    public Rental? Rental { get; set; }

    public int EquipmentUnitId { get; set; }
    public EquipmentUnit? EquipmentUnit { get; set; }

    // Rental status
    public RentalItemStatus Status { get; set; }
        = RentalItemStatus.Reserved;

    // Rental dates
    public DateOnly StartDate { get; set; }
    public DateOnly DueDate { get; set; }
    public DateOnly? CheckoutDate { get; set; }
    public DateOnly? ReturnDate { get; set; }

    // Checkout information
    public EquipmentCondition? CheckoutCondition { get; set; }
    public string? CheckoutNotes { get; set; }

    // Return information
    public EquipmentCondition? ReturnCondition { get; set; }
    public string? ReturnNotes { get; set; }
    public bool MaintenanceRequiredOnReturn { get; set; }

    // Financial information
    public decimal DailyPrice { get; set; }
    public decimal LateFeeMultiplier { get; set; } = 1.50m;

    public decimal DamageFee { get; set; } = 0m;
    public string? DamageFeeReason { get; set; }

    public decimal? FinalBaseCost { get; set; }
    public decimal? FinalLateFee { get; set; }

    // Cancellation information
    public DateTime? CancelledAt { get; set; }
    public RentalCancellationReason? CancellationReason { get; set; }
    public string? CancellationNotes { get; set; }

    // Record timestamps
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Extension history
    public ICollection<RentalItemExtension> Extensions { get; set; }
        = new List<RentalItemExtension>();
}