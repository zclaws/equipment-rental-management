namespace server.DTOs.Rentals;

public class RentalItemCostResponse
{
    public int RentalItemId { get; set; }

    public decimal DailyPrice { get; set; }

    public decimal LateFeeMultiplier { get; set; }

    // Rental duration
    public int ScheduledDays { get; set; }

    public int CurrentOverdueDays { get; set; }

    public int HistoricalOverdueDays { get; set; }

    // Cost breakdown
    public decimal BaseCost { get; set; }

    public decimal ExtensionLateSurcharge { get; set; }

    public decimal CurrentLateFee { get; set; }

    public decimal TotalLateFee { get; set; }

    public decimal DamageFee { get; set; }

    public decimal TotalCost { get; set; }

    // Calculation status
    public bool IsFinalized { get; set; }
}