using server.Enums;

namespace server.DTOs.Rentals;

public class RentalOperationResponse
{
    public int RentalId { get; set; }

    public string RentalReference { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;

    public RentalStatus Status { get; set; }

    // Operation summary
    public int AffectedItemCount { get; set; }

    public int OutstandingItemCount { get; set; }

    public List<RentalItemResponse> AffectedItems { get; set; } = new();

    // Updated financial information
    public RentalFinancialSummaryResponse FinancialSummary { get; set; } = new();

    // Non-blocking warnings
    public List<string> Warnings { get; set; } = new();
}