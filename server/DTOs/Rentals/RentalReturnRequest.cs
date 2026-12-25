using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalReturnRequest
{
    [Range(1, int.MaxValue)]
    public int RentalId { get; set; }

    [Required]
    [MinLength(1)]
    public List<RentalReturnItemRequest> Items { get; set; } = new();
}