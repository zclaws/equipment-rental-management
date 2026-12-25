using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalCreateRequest
{
    [Range(1, int.MaxValue)]
    public int CustomerId { get; set; }

    [StringLength(2000)]
    public string? Notes { get; set; }

    [Required]
    [MinLength(1)]
    public List<RentalItemCreateRequest> Items { get; set; } = new();
}