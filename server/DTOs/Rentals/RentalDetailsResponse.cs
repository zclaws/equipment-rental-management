using server.DTOs.Payments;

namespace server.DTOs.Rentals;

public class RentalDetailsResponse : RentalListResponse
{
    // Customer contact information
    public string? CustomerEmail { get; set; }

    public string? CustomerPhone { get; set; }

    // General rental notes
    public string? Notes { get; set; }

    // Rental items
    public List<RentalItemResponse> RentalItems { get; set; } = new();

    // Financial information
    public RentalFinancialSummaryResponse FinancialSummary { get; set; } = new();

    // Payment and refund history
    public List<RentalPaymentResponse> Payments { get; set; } = new();

    // Customer eligibility
    public RentalEligibilityResponse Eligibility { get; set; } = new();
}