using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs;

public class CustomerQuery : PaginationRequest
{
    [StringLength(150)]
    public string? Search { get; set; }

    public bool? IsActive { get; set; }

    public bool? HasActiveRental { get; set; }

    public bool? HasOverdueRental { get; set; }

    public CustomerRentalActivity? RentalActivity { get; set; }
}