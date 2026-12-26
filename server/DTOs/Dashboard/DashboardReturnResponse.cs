namespace server.DTOs.Dashboard;

public class DashboardReturnResponse
{
    public int RentalItemId { get; set; }

    public int RentalId { get; set; }

    public string RentalReference { get; set; }
        = string.Empty;

    public string CustomerName { get; set; }
        = string.Empty;

    public string EquipmentName { get; set; }
        = string.Empty;

    public string AssetTag { get; set; }
        = string.Empty;

    public DateOnly DueDate { get; set; }

    public string DisplayStatus { get; set; }
        = string.Empty;
}