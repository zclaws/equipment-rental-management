using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Rentals;

public class RentalCancellationRequest
{
    [Required]
    public RentalCancellationReason? Reason { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }
}