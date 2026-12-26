namespace server.DTOs.Dashboard;

public class DashboardResponse
{
    public DateOnly BusinessDate { get; set; }

    public DateTime GeneratedAt { get; set; }

    public DashboardStatisticsResponse Statistics { get; set; }
        = new();

    public List<DashboardReturnResponse> UpcomingReturns { get; set; }
        = new();

    public List<DashboardInventoryResponse> InventoryByCategory { get; set; }
        = new();

    public List<DashboardReservationResponse> UpcomingReservations { get; set; }
        = new();

    public DashboardFinancialResponse FinancialOverview { get; set; }
        = new();
}