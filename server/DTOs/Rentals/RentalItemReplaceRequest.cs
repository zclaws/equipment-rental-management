using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalItemReplaceRequest
{
    [Range(1, int.MaxValue)]
    public int EquipmentUnitId { get; set; }
}