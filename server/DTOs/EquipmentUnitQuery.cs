using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs;

public class EquipmentUnitQuery : PaginationRequest
{
    [StringLength(150)]
    public string? Search { get; set; }

    public EquipmentUnitStatus? Status { get; set; }

    public EquipmentCondition? Condition { get; set; }
}