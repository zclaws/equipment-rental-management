using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Rentals;

public class RentalCheckoutItemRequest
{
    [Range(1, int.MaxValue)]
    public int RentalItemId { get; set; }

    [Required]
    public EquipmentCondition? CheckoutCondition { get; set; }

    [StringLength(1000)]
    public string? CheckoutNotes { get; set; }

    public bool ConfirmInspection { get; set; }
}