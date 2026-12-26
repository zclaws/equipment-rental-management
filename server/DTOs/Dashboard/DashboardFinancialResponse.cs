namespace server.DTOs.Dashboard;

public class DashboardFinancialResponse
{
    public DateOnly PeriodStart { get; set; }

    public DateOnly PeriodEnd { get; set; }

    public decimal PaymentsReceived { get; set; }

    public decimal RefundsIssued { get; set; }

    public decimal NetPayments { get; set; }

    public decimal OutstandingBalance { get; set; }
}