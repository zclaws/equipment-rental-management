using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalItemExtendRequest
{
    [Required]
    public DateOnly? NewDueDate { get; set; }

    [StringLength(1000)]
    public string? Reason { get; set; }

    public bool ConfirmOverdueExtension { get; set; }
}