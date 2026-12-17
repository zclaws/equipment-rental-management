using server.Enums;

namespace server.Models;

public class EquipmentUnit
{
    public int Id { get; set; }

    public string AssetTag { get; set; } = string.Empty;

    public int UnitNumber { get; set; }

    public EquipmentUnitStatus Status { get; set; }
        = EquipmentUnitStatus.Available;

    public EquipmentCondition Condition { get; set; }
        = EquipmentCondition.Good;

    public DateOnly? PurchaseDate { get; set; }

    public decimal? PurchasePrice { get; set; }

    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public int EquipmentId { get; set; }

    public Equipment? Equipment { get; set; }

    public ICollection<RentalItem> RentalItems { get; set; }
        = new List<RentalItem>();
}