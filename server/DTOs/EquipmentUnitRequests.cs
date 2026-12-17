using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs;

public class EquipmentUnitRequest
{
    [Range(1, int.MaxValue)]
    public int EquipmentId { get; set; }

    [Range(1, 100)]
    public int Quantity { get; set; } = 1;

    public EquipmentCondition Condition { get; set; }
        = EquipmentCondition.Good;

    public DateOnly? PurchaseDate { get; set; }

    [Range(0, 99999999.99)]
    public decimal? PurchasePrice { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }
}

public class EquipmentUnitUpdateRequest
{
    public EquipmentCondition Condition { get; set; }

    public DateOnly? PurchaseDate { get; set; }

    [Range(0, 99999999.99)]
    public decimal? PurchasePrice { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }
}

public class EquipmentUnitStatusRequest
{
    [Required]
    public EquipmentUnitStatus? Status { get; set; }
}