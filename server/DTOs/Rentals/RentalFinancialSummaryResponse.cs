using server.Enums;

namespace server.DTOs.Rentals;

public class RentalFinancialSummaryResponse
{
    public int RentalId { get; set; }

    // Cost breakdown
    public decimal BaseCost { get; set; }

    public decimal TotalLateFee { get; set; }

    public decimal TotalDamageFee { get; set; }

    public decimal TotalCost { get; set; }

    // Payment breakdown
    public decimal TotalPayments { get; set; }

    public decimal TotalRefunds { get; set; }

    public decimal NetPayments { get; set; }

    // Outstanding amounts
    public decimal OutstandingBalance { get; set; }

    public decimal RefundDue { get; set; }

    public RentalPaymentStatus PaymentStatus { get; set; }

    // Calculation information
    public bool IsFinalized { get; set; }

    public DateOnly CalculatedAsOf { get; set; }
}