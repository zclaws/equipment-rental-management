namespace server.Models;

public class RentalItemExtension
{
    public int Id { get; set; }

    public int RentalItemId { get; set; }
    public RentalItem? RentalItem { get; set; }

    // Extension dates
    public DateOnly PreviousDueDate { get; set; }
    public DateOnly NewDueDate { get; set; }
    public DateOnly ExtensionDate { get; set; }

    // Financial information
    public int OverdueDaysBeforeExtension { get; set; }
    public decimal LateSurcharge { get; set; } = 0m;

    // Extension information
    public string? Reason { get; set; }
    public DateTime ExtendedAt { get; set; } = DateTime.UtcNow;
}