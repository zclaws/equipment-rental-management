namespace server.DTOs.Dashboard;

public class DashboardInventoryResponse
{
    public int CategoryId { get; set; }

    public string CategoryName { get; set; }
        = string.Empty;

    public int TotalQuantity { get; set; }

    public int AvailableQuantity { get; set; }
}