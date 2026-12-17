using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs;

public class RentalItemRequest
{
    [Range(1, int.MaxValue)]
    public int RentalId { get; set; }

    [Range(1, int.MaxValue)]
    public int EquipmentUnitId { get; set; }

    [Required]
    public DateOnly? StartDate { get; set; }

    [Required]
    public DateOnly? DueDate { get; set; }
}

public class RentalItemReturnRequest
{
    [Required]
    public EquipmentCondition? ReturnCondition { get; set; }

    [StringLength(1000)]
    public string? ReturnNotes { get; set; }
}