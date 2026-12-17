using server.Enums;

namespace server.Models;

public class RentalItem
{
    public int Id { get; set; }

    public int RentalId { get; set; }

    public Rental? Rental { get; set; }

    public int EquipmentUnitId { get; set; }

    public EquipmentUnit? EquipmentUnit { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly DueDate { get; set; }

    public DateOnly? CheckoutDate { get; set; }

    public DateOnly? ReturnDate { get; set; }

    public decimal DailyPrice { get; set; }

    public RentalItemStatus Status { get; set; }
        = RentalItemStatus.Reserved;

    public EquipmentCondition? CheckoutCondition { get; set; }

    public EquipmentCondition? ReturnCondition { get; set; }

    public string? ReturnNotes { get; set; }
}