using System.ComponentModel.DataAnnotations;

namespace server.DTOs;

public class CustomerQuery : PaginationRequest
{
    [StringLength(150)]
    public string? Search { get; set; }

    public bool? IsActive { get; set; }

    public bool? HasActiveRental { get; set; }

    public bool? HasOverdueRental { get; set; }
}