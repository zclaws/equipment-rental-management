namespace server.DTOs.Rentals;

public class RentalItemExtensionResponse
{
    public int Id { get; set; }

    public int RentalItemId { get; set; }

    public DateOnly PreviousDueDate { get; set; }

    public DateOnly NewDueDate { get; set; }

    public DateOnly ExtensionDate { get; set; }

    public int OverdueDaysBeforeExtension { get; set; }

    public decimal LateSurcharge { get; set; }

    public string? Reason { get; set; }

    public DateTime ExtendedAt { get; set; }
}