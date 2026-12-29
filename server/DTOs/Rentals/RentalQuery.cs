using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Rentals;

public class RentalQuery
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;

    public string? Search { get; set; }

    public string Status { get; set; } = "All";

    public string RentalActivity { get; set; } = "All";

    public string PaymentStatus { get; set; } = "All";

    public string SortBy { get; set; } = "rentalActivity";

    public bool SortDescending { get; set; } = true;
}