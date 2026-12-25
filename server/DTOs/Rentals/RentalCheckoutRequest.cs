using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalCheckoutRequest
{
    [Range(1, int.MaxValue)]
    public int RentalId { get; set; }

    [Required]
    [MinLength(1)]
    public List<RentalCheckoutItemRequest> Items { get; set; } = new();
}