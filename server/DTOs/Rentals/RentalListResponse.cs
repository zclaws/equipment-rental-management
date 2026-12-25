using server.Enums;

namespace server.DTOs.Rentals;

public class RentalListResponse
{
    public int Id { get; set; }

    public string RentalReference { get; set; } = string.Empty;

    // Customer information
    public int CustomerId { get; set; }

    public string CustomerName { get; set; } = string.Empty;

    public bool IsCustomerActive { get; set; }

    // Rental status
    public RentalStatus Status { get; set; }

    // Item counts
    public int TotalItems { get; set; }

    public int ReservedItems { get; set; }

    public int ExpiredItems { get; set; }

    public int BorrowedItems { get; set; }

    public int OverdueItems { get; set; }

    public int ReturnedItems { get; set; }

    public int CancelledItems { get; set; }

    // Financial summary
    public decimal TotalCost { get; set; }

    public decimal NetPayments { get; set; }

    public decimal OutstandingBalance { get; set; }

    public decimal RefundDue { get; set; }

    public RentalPaymentStatus PaymentStatus { get; set; }

    // Timestamps
    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime? CancelledAt { get; set; }
}