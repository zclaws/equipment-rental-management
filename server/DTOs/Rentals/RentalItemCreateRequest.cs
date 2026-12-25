using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalItemCreateRequest
{
    [Range(1, int.MaxValue)]
    public int EquipmentUnitId { get; set; }

    [Required]
    public DateOnly? StartDate { get; set; }

    [Required]
    public DateOnly? DueDate { get; set; }
}