using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalItemDatesRequest
{
    [Required]
    public DateOnly? StartDate { get; set; }

    [Required]
    public DateOnly? DueDate { get; set; }
}