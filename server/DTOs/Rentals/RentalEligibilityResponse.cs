namespace server.DTOs.Rentals;

public class RentalEligibilityResponse
{
    public int CustomerId { get; set; }

    // Customer restriction information
    public bool IsCustomerActive { get; set; }

    public bool HasOverdueItems { get; set; }

    public bool HasOutstandingCompletedRentalBalance { get; set; }

    public decimal OutstandingCompletedRentalBalance { get; set; }

    // Existing rental information
    public bool HasActiveRental { get; set; }

    public int? ActiveRentalId { get; set; }

    // Operation permissions
    public bool CanCreateRental { get; set; }

    public bool CanAddItems { get; set; }

    public bool CanCheckout { get; set; }

    public bool CanReschedule { get; set; }

    public bool CanReplace { get; set; }

    public bool CanExtend { get; set; }

    public bool CanExtendOverdue { get; set; }

    // Restriction messages
    public List<string> RestrictionReasons { get; set; } = new();
}