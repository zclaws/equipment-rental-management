using Microsoft.EntityFrameworkCore;
using server.Data;
using server.DTOs.Dashboard;
using server.Enums;

namespace server.Services;

public class DashboardService
{
    private readonly AppDbContext _context;
    private readonly TransactionService _transactionService;
    private readonly RentalPricingService _pricingService;
    private readonly BusinessDateProvider _businessDateProvider;

    private const int PreviewLimit = 5;

    public DashboardService(
        AppDbContext context,
        TransactionService transactionService,
        RentalPricingService pricingService,
        BusinessDateProvider businessDateProvider)
    {
        _context = context;
        _transactionService = transactionService;
        _pricingService = pricingService;
        _businessDateProvider = businessDateProvider;
    }

    // Retrieve the complete dashboard
    public async Task<DashboardResponse> GetDashboardAsync()
    {
        return await _transactionService
            .ExecuteAsync<DashboardResponse>(async () =>
            {
                var generatedAt = _businessDateProvider.GetUtcNow();

                var today = _businessDateProvider.GetBusinessDate(
                    new DateTimeOffset(generatedAt)
                );

                return new DashboardResponse
                {
                    BusinessDate = today,
                    GeneratedAt = generatedAt,

                    Statistics =
                        await GetStatisticsAsync(today),

                    UpcomingReturns =
                        await GetUpcomingReturnsAsync(today),

                    InventoryByCategory =
                        await GetInventoryByCategoryAsync(),

                    UpcomingReservations =
                        await GetUpcomingReservationsAsync(today),

                    FinancialOverview =
                        await GetFinancialOverviewAsync(today)
                };
            });
    }

    // Dashboard statistics
    private async Task<DashboardStatisticsResponse>
        GetStatisticsAsync(DateOnly today)
    {
        var equipmentStatistics = await _context.EquipmentUnits
            .AsNoTracking()
            .GroupBy(u => 1)
            .Select(g => new
            {
                Total = g.Count(u =>
                    u.Status != EquipmentUnitStatus.Retired),

                Available = g.Count(u =>
                    u.Status == EquipmentUnitStatus.Available &&
                    u.Equipment!.IsActive)
            })
            .FirstOrDefaultAsync();

        var customerStatistics = await _context.Customers
            .AsNoTracking()
            .GroupBy(c => 1)
            .Select(g => new
            {
                Total = g.Count(),
                Active = g.Count(c => c.IsActive)
            })
            .FirstOrDefaultAsync();

        var activeRentals = await _context.Rentals
            .CountAsync(r => r.Status == RentalStatus.Active);

        var dueTodayRentals = await _context.RentalItems
            .Where(i =>
                i.Status == RentalItemStatus.Active &&
                i.DueDate == today)
            .Select(i => i.RentalId)
            .Distinct()
            .CountAsync();

        var overdueRentals = await _context.RentalItems
            .Where(i =>
                i.Status == RentalItemStatus.Active &&
                i.DueDate < today)
            .Select(i => i.RentalId)
            .Distinct()
            .CountAsync();

        return new DashboardStatisticsResponse
        {
            TotalEquipmentUnits =
                equipmentStatistics?.Total ?? 0,

            AvailableEquipmentUnits =
                equipmentStatistics?.Available ?? 0,

            TotalCustomers =
                customerStatistics?.Total ?? 0,

            ActiveCustomers =
                customerStatistics?.Active ?? 0,

            ActiveRentals = activeRentals,

            DueTodayRentals = dueTodayRentals,

            OverdueRentals = overdueRentals
        };
    }

    // Upcoming and overdue equipment returns
    private async Task<List<DashboardReturnResponse>>
        GetUpcomingReturnsAsync(DateOnly today)
    {
        var query = _context.RentalItems
            .AsNoTracking()
            .Where(i => i.Status == RentalItemStatus.Active);

        // Include all overdue returns and returns due today
        var urgentCount = await query
            .CountAsync(i => i.DueDate <= today);

        var limit = Math.Max(PreviewLimit, urgentCount);

        var returns = await query
            .OrderBy(i => i.DueDate)
            .ThenBy(i => i.Id)
            .Take(limit)
            .Select(i => new DashboardReturnResponse
            {
                RentalItemId = i.Id,
                RentalId = i.RentalId,

                CustomerName =
                    i.Rental!.Customer!.FirstName + " " +
                    i.Rental.Customer.LastName,

                EquipmentName =
                    i.EquipmentUnit!.Equipment!.Name,

                AssetTag = i.EquipmentUnit.AssetTag,

                DueDate = i.DueDate
            })
            .ToListAsync();

        foreach (var item in returns)
        {
            item.RentalReference =
                GetRentalReference(item.RentalId);

            item.DisplayStatus =
                item.DueDate < today
                    ? "Overdue"
                    : item.DueDate == today
                        ? "Due today"
                        : "Upcoming";
        }

        return returns;
    }

    // Physical inventory grouped by category
    private async Task<List<DashboardInventoryResponse>>
        GetInventoryByCategoryAsync()
    {
        return await _context.Categories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .ThenBy(c => c.Id)
            .Select(c => new DashboardInventoryResponse
            {
                CategoryId = c.Id,
                CategoryName = c.Name,

                TotalQuantity = c.Equipment
                    .SelectMany(e => e.EquipmentUnits)
                    .Count(u =>
                        u.Status != EquipmentUnitStatus.Retired),

                AvailableQuantity = c.Equipment
                    .Where(e => e.IsActive)
                    .SelectMany(e => e.EquipmentUnits)
                    .Count(u =>
                        u.Status == EquipmentUnitStatus.Available)
            })
            .ToListAsync();
    }

    // Outstanding reservations awaiting pickup
    private async Task<List<DashboardReservationResponse>>
        GetUpcomingReservationsAsync(DateOnly today)
    {
        var query = _context.RentalItems
            .AsNoTracking()
            .Where(i =>
                i.Status == RentalItemStatus.Reserved &&
                i.Rental!.Status == RentalStatus.Active &&
                i.DueDate >= today);

        // Include all awaiting pickups and today's reservations
        var urgentCount = await query
            .CountAsync(i => i.StartDate <= today);

        var limit = Math.Max(PreviewLimit, urgentCount);

        var reservations = await query
            .OrderBy(i => i.StartDate)
            .ThenBy(i => i.DueDate)
            .ThenBy(i => i.Id)
            .Take(limit)
            .Select(i => new DashboardReservationResponse
            {
                RentalItemId = i.Id,
                RentalId = i.RentalId,

                CustomerName =
                    i.Rental!.Customer!.FirstName + " " +
                    i.Rental.Customer.LastName,

                EquipmentName =
                    i.EquipmentUnit!.Equipment!.Name,

                AssetTag = i.EquipmentUnit.AssetTag,

                StartDate = i.StartDate,
                DueDate = i.DueDate
            })
            .ToListAsync();

        foreach (var item in reservations)
        {
            item.RentalReference =
                GetRentalReference(item.RentalId);

            item.DisplayStatus =
                item.StartDate < today
                    ? "Missed pickup"
                    : item.StartDate == today
                        ? "Pickup today"
                        : "Upcoming";
        }

        return reservations;
    }

    // Monthly financial overview
    private async Task<DashboardFinancialResponse>
        GetFinancialOverviewAsync(DateOnly today)
    {
        var periodStart = new DateOnly(
            today.Year,
            today.Month,
            1
        );

        var nextPeriodStart = periodStart.AddMonths(1);
        var periodEnd = nextPeriodStart.AddDays(-1);

        var utcStart = _businessDateProvider
            .GetUtcStartOfDay(periodStart);

        var utcEnd = _businessDateProvider
            .GetUtcStartOfDay(nextPeriodStart);

        // Payments received during the current business month
        var paymentsReceived = await _context.RentalPayments
            .AsNoTracking()
            .Where(p =>
                p.PaidAt >= utcStart &&
                p.PaidAt < utcEnd)
            .SumAsync(p => (decimal?)p.Amount) ?? 0m;

        // Refunds issued during the current business month
        var refundsIssued = await _context.RentalRefunds
            .AsNoTracking()
            .Where(r =>
                r.RefundedAt >= utcStart &&
                r.RefundedAt < utcEnd)
            .SumAsync(r => (decimal?)r.Amount) ?? 0m;

        // Load the data required by the existing pricing service
        var rentals = await _context.Rentals
            .AsNoTracking()
            .Where(r => r.RentalItems.Any())
            .Include(r => r.RentalItems)
                .ThenInclude(i => i.Extensions)
            .Include(r => r.Payments)
                .ThenInclude(p => p.Refunds)
            .AsSplitQuery()
            .ToListAsync();

        // Calculate outstanding balances using existing business logic
        decimal outstandingBalance = 0m;

        foreach (var rental in rentals)
        {
            var financialSummary =
                _pricingService.CalculateFinancialSummary(
                    rental,
                    today
                );

            outstandingBalance +=
                financialSummary.OutstandingBalance;
        }

        return new DashboardFinancialResponse
        {
            PeriodStart = periodStart,
            PeriodEnd = periodEnd,

            PaymentsReceived = paymentsReceived,
            RefundsIssued = refundsIssued,

            NetPayments = paymentsReceived - refundsIssued,

            OutstandingBalance = outstandingBalance
        };
    }

    // Format rental reference consistently
    private static string GetRentalReference(int rentalId)
    {
        return $"RNT-{rentalId:D6}";
    }
}
