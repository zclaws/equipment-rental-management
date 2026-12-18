using System.ComponentModel.DataAnnotations;

namespace server.DTOs;

public class PaginationRequest
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 50)]
    public int PageSize { get; set; } = 10;

    [StringLength(50)]
    public string? SortBy { get; set; }

    public bool SortDescending { get; set; } = false;
}