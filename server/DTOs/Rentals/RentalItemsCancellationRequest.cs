using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Rentals;

public class RentalItemsCancellationRequest
{
    [Range(1, int.MaxValue)]
    public int RentalId { get; set; }

    [Required]
    [MinLength(1)]
    public List<int> RentalItemIds { get; set; } = new();

    [Required]
    public RentalCancellationReason? Reason { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }
}