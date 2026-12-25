using server.Enums;

namespace server.DTOs.Rentals;

public class RentalItemResponse
{
    public int Id { get; set; }

    public int RentalId { get; set; }

    // Equipment information
    public int EquipmentId { get; set; }

    public string EquipmentName { get; set; } = string.Empty;

    public int EquipmentUnitId { get; set; }

    public string AssetTag { get; set; } = string.Empty;

    public EquipmentUnitStatus EquipmentUnitStatus { get; set; }

    public EquipmentCondition EquipmentUnitCondition { get; set; }

    public bool IsEquipmentActive { get; set; }

    // Rental status
    public RentalItemStatus Status { get; set; }

    public string DisplayStatus { get; set; } = string.Empty;

    public bool IsOverdue { get; set; }

    public bool IsExpired { get; set; }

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

    // Pricing information
    public decimal DailyPrice { get; set; }

    public decimal LateFeeMultiplier { get; set; }

    public decimal DamageFee { get; set; }

    public string? DamageFeeReason { get; set; }

    public decimal? FinalBaseCost { get; set; }

    public decimal? FinalLateFee { get; set; }

    public RentalItemCostResponse Cost { get; set; } = new();

    // Cancellation information
    public DateTime? CancelledAt { get; set; }

    public RentalCancellationReason? CancellationReason { get; set; }

    public string? CancellationNotes { get; set; }

    // Extension information
    public int ExtensionCount { get; set; }

    // Timestamps
    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}