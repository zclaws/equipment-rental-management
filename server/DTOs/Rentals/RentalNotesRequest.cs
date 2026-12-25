using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalNotesRequest
{
    [StringLength(2000)]
    public string? Notes { get; set; }
}