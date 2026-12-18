using System.ComponentModel.DataAnnotations;

namespace server.DTOs;

public class EquipmentQuery : PaginationRequest
{
    [StringLength(150)]
    public string? Search { get; set; }

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    public bool? IsActive { get; set; }
}