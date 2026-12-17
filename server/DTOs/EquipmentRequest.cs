using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs;

public class EquipmentRequest
{
    [Required]
    [StringLength(150)]
    public string Name { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [Range(0, 99999999.99)]
    public decimal DailyPrice { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }
}

public class EquipmentCreateRequest : EquipmentRequest
{
    [Range(0, 100)]
    public int InitialQuantity { get; set; } = 0;

    public EquipmentCondition InitialCondition { get; set; }
        = EquipmentCondition.Good;

    public DateOnly? PurchaseDate { get; set; }

    [Range(0, 99999999.99)]
    public decimal? PurchasePrice { get; set; }

    [StringLength(1000)]
    public string? UnitNotes { get; set; }
}

public class EquipmentStatusRequest
    {
        [Required]
        public bool? IsActive { get; set; }
    }