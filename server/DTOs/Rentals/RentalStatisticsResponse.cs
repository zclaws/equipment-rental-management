namespace server.DTOs.Rentals;

public class RentalStatisticsResponse
{
    public int ActiveRentals { get; set; }

    public int ReservedItems { get; set; }

    public int BorrowedItems { get; set; }

    public int OverdueItems { get; set; }
}