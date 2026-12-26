namespace server.DTOs.Dashboard;

public class DashboardStatisticsResponse
{
    public int TotalEquipmentUnits { get; set; }

    public int AvailableEquipmentUnits { get; set; }

    public int TotalCustomers { get; set; }

    public int ActiveCustomers { get; set; }

    public int ActiveRentals { get; set; }

    public int DueTodayRentals { get; set; }

    public int OverdueRentals { get; set; }
}