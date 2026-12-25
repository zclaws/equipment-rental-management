using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Rentals;

public class RentalReturnItemRequest
{
    [Range(1, int.MaxValue)]
    public int RentalItemId { get; set; }

    [Required]
    public EquipmentCondition? ReturnCondition { get; set; }

    [StringLength(1000)]
    public string? ReturnNotes { get; set; }

    public bool MaintenanceRequiredOnReturn { get; set; }

    [Range(typeof(decimal), "0", "9999999999999999.99")]
    public decimal DamageFee { get; set; } = 0m;

    [StringLength(1000)]
    public string? DamageFeeReason { get; set; }
}