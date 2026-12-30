
using System.Globalization;
using server.Enums;
using server.Models;
using server.Services;
using Xunit;

namespace server.Tests.Services;

public class RentalFinancialSummaryTests
{
    private readonly RentalPricingService _service = new();

    private static readonly DateOnly Today = new(2026, 12, 29);

    // =========================
    // Test helpers
    // =========================

    private static decimal Money(string amount)
    {
        return decimal.Parse(amount, CultureInfo.InvariantCulture);
    }

    private static Rental CreateRental()
    {
        return new Rental
        {
            Id = 1,
            CustomerId = 1,
            Status = RentalStatus.Active
        };
    }

    private static RentalItem CreateItem(
        RentalItemStatus status = RentalItemStatus.Reserved,
        decimal dailyPrice = 20m)
    {
        return new RentalItem
        {
            RentalId = 1,
            Status = status,
            StartDate = Today,
            DueDate = Today.AddDays(2),
            DailyPrice = dailyPrice,
            LateFeeMultiplier = 1.50m
        };
    }

    private static RentalPayment CreatePayment(
        decimal amount,
        params decimal[] refunds)
    {
        var payment = new RentalPayment
        {
            RentalId = 1,
            Amount = amount
        };

        foreach (var refund in refunds)
        {
            payment.Refunds.Add(new RentalRefund
            {
                Amount = refund,
                Reason = "Test refund"
            });
        }

        return payment;
    }

    // =========================
    // Payment aggregation
    // =========================

    [Fact]
    public void CalculateTotalPayments_NoPayments_ReturnsZero()
    {
        var rental = CreateRental();

        var result = _service.CalculateTotalPayments(rental);

        Assert.Equal(0m, result);
    }

    [Fact]
    public void CalculateTotalPayments_MultiplePayments_ReturnsSum()
    {
        var rental = CreateRental();

        rental.Payments.Add(CreatePayment(50m));
        rental.Payments.Add(CreatePayment(25.50m));
        rental.Payments.Add(CreatePayment(10m));

        var result = _service.CalculateTotalPayments(rental);

        Assert.Equal(85.50m, result);
    }

    // =========================
    // Refund aggregation
    // =========================

    [Fact]
    public void CalculateTotalRefunds_NoRefunds_ReturnsZero()
    {
        var rental = CreateRental();

        rental.Payments.Add(CreatePayment(100m));

        var result = _service.CalculateTotalRefunds(rental);

        Assert.Equal(0m, result);
    }

    [Fact]
    public void CalculateTotalRefunds_MultiplePaymentsAndRefunds_ReturnsSum()
    {
        var rental = CreateRental();

        rental.Payments.Add(
            CreatePayment(100m, 10m, 15m)
        );

        rental.Payments.Add(
            CreatePayment(50m, 5m)
        );

        var result = _service.CalculateTotalRefunds(rental);

        Assert.Equal(30m, result);
    }

    // =========================
    // Net payments
    // =========================

    [Theory]
    [InlineData("100", "0", "100")]
    [InlineData("100", "25", "75")]
    [InlineData("100", "100", "0")]
    [InlineData("0", "0", "0")]
    public void CalculateNetPayments_ReturnsExpectedAmount(
        string payments,
        string refunds,
        string expected)
    {
        var result = _service.CalculateNetPayments(
            Money(payments),
            Money(refunds)
        );

        Assert.Equal(Money(expected), result);
    }

    [Fact]
    public void CalculateNetPayments_NegativePayments_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateNetPayments(-10m, 0m)
        );
    }

    [Fact]
    public void CalculateNetPayments_NegativeRefunds_Throws()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateNetPayments(100m, -10m)
        );
    }

    [Fact]
    public void CalculateNetPayments_RefundsExceedPayments_Throws()
    {
        Assert.Throws<InvalidOperationException>(() =>
            _service.CalculateNetPayments(50m, 60m)
        );
    }

    // =========================
    // Outstanding balance
    // =========================

    [Theory]
    [InlineData("100", "0", "100")]
    [InlineData("100", "40", "60")]
    [InlineData("100", "100", "0")]
    [InlineData("100", "120", "0")]
    [InlineData("0", "0", "0")]
    public void CalculateOutstandingBalance_ReturnsExpectedBalance(
        string totalCost,
        string netPayments,
        string expected)
    {
        var result = _service.CalculateOutstandingBalance(
            Money(totalCost),
            Money(netPayments)
        );

        Assert.Equal(Money(expected), result);
    }

    // =========================
    // Refund due
    // =========================

    [Theory]
    [InlineData("100", "0", "0")]
    [InlineData("100", "50", "0")]
    [InlineData("100", "100", "0")]
    [InlineData("100", "125", "25")]
    [InlineData("0", "50", "50")]
    public void CalculateRefundDue_ReturnsExpectedAmount(
        string totalCost,
        string netPayments,
        string expected)
    {
        var result = _service.CalculateRefundDue(
            Money(totalCost),
            Money(netPayments)
        );

        Assert.Equal(Money(expected), result);
    }

    // =========================
    // Payment status
    // =========================

    [Theory]
    [InlineData("0", "0", RentalPaymentStatus.NotRequired)]
    [InlineData("100", "0", RentalPaymentStatus.Unpaid)]
    [InlineData("100", "40", RentalPaymentStatus.PartiallyPaid)]
    [InlineData("100", "100", RentalPaymentStatus.Paid)]
    [InlineData("100", "120", RentalPaymentStatus.Overpaid)]
    [InlineData("0", "50", RentalPaymentStatus.Overpaid)]
    public void CalculatePaymentStatus_ReturnsExpectedStatus(
        string totalCost,
        string netPayments,
        RentalPaymentStatus expected)
    {
        var result = _service.CalculatePaymentStatus(
            Money(totalCost),
            Money(netPayments)
        );

        Assert.Equal(expected, result);
    }

    // =========================
    // Invalid financial amounts
    // =========================

    [Theory]
    [InlineData("-10", "0")]
    [InlineData("100", "-10")]
    public void FinancialCalculations_NegativeAmounts_Throw(
        string totalCost,
        string netPayments)
    {
        var cost = Money(totalCost);
        var payments = Money(netPayments);

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateOutstandingBalance(cost, payments)
        );

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculateRefundDue(cost, payments)
        );

        Assert.Throws<ArgumentOutOfRangeException>(() =>
            _service.CalculatePaymentStatus(cost, payments)
        );
    }

    // =========================
    // Financial summaries
    // =========================

    [Fact]
    public void CalculateFinancialSummary_EmptyRental_Throws()
    {
        var rental = CreateRental();

        Assert.Throws<InvalidOperationException>(() =>
            _service.CalculateFinancialSummary(rental, Today)
        );
    }

    [Fact]
    public void CalculateFinancialSummary_UnpaidRental_ReturnsOutstandingCost()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(CreateItem());

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(rental.Id, result.RentalId);
        Assert.Equal(60m, result.BaseCost);
        Assert.Equal(0m, result.TotalLateFee);
        Assert.Equal(0m, result.TotalDamageFee);
        Assert.Equal(60m, result.TotalCost);

        Assert.Equal(0m, result.TotalPayments);
        Assert.Equal(0m, result.TotalRefunds);
        Assert.Equal(0m, result.NetPayments);

        Assert.Equal(60m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);
        Assert.Equal(RentalPaymentStatus.Unpaid, result.PaymentStatus);

        Assert.False(result.IsFinalized);
        Assert.Equal(Today, result.CalculatedAsOf);
    }

    [Fact]
    public void CalculateFinancialSummary_PartiallyPaidRental_ReturnsRemainingBalance()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(CreateItem());
        rental.Payments.Add(CreatePayment(25m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(60m, result.TotalCost);
        Assert.Equal(25m, result.NetPayments);
        Assert.Equal(35m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);

        Assert.Equal(
            RentalPaymentStatus.PartiallyPaid,
            result.PaymentStatus
        );
    }

    [Fact]
    public void CalculateFinancialSummary_FullyPaidRental_HasNoOutstandingBalance()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(CreateItem());
        rental.Payments.Add(CreatePayment(60m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(60m, result.TotalCost);
        Assert.Equal(60m, result.NetPayments);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);
        Assert.Equal(RentalPaymentStatus.Paid, result.PaymentStatus);
    }

    [Fact]
    public void CalculateFinancialSummary_OverpaidRental_ReturnsRefundDue()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(CreateItem());
        rental.Payments.Add(CreatePayment(100m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(60m, result.TotalCost);
        Assert.Equal(100m, result.NetPayments);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(40m, result.RefundDue);
        Assert.Equal(RentalPaymentStatus.Overpaid, result.PaymentStatus);
    }

    [Fact]
    public void CalculateFinancialSummary_RefundRecorded_UpdatesPaymentStatus()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(CreateItem());
        rental.Payments.Add(CreatePayment(100m, 40m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(100m, result.TotalPayments);
        Assert.Equal(40m, result.TotalRefunds);
        Assert.Equal(60m, result.NetPayments);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);
        Assert.Equal(RentalPaymentStatus.Paid, result.PaymentStatus);
    }

    [Fact]
    public void CalculateFinancialSummary_CancelledItems_HaveNoCharges()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Cancelled)
        );

        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Cancelled)
        );

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(0m, result.TotalCost);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);

        Assert.Equal(
            RentalPaymentStatus.NotRequired,
            result.PaymentStatus
        );

        Assert.True(result.IsFinalized);
    }

    [Fact]
    public void CalculateFinancialSummary_CancelledPaidItem_RequiresRefund()
    {
        var rental = CreateRental();

        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Cancelled)
        );

        rental.Payments.Add(CreatePayment(60m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(0m, result.TotalCost);
        Assert.Equal(60m, result.NetPayments);
        Assert.Equal(60m, result.RefundDue);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(RentalPaymentStatus.Overpaid, result.PaymentStatus);
        Assert.True(result.IsFinalized);
    }

    [Fact]
    public void CalculateFinancialSummary_MultipleItemStatuses_AggregatesAllCosts()
    {
        var rental = CreateRental();

        // Reserved item: 3 days x $20 = $60
        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Reserved)
        );

        // Active overdue item:
        // Base cost $60 + late fee $30 = $90
        var activeItem = CreateItem(RentalItemStatus.Active);

        activeItem.StartDate = Today.AddDays(-3);
        activeItem.DueDate = Today.AddDays(-1);
        activeItem.CheckoutDate = activeItem.StartDate;

        rental.RentalItems.Add(activeItem);

        // Returned item:
        // Base cost $60 + late fee $30 + damage fee $15 = $105
        var returnedItem = CreateItem(RentalItemStatus.Returned);

        returnedItem.StartDate = Today.AddDays(-5);
        returnedItem.DueDate = Today.AddDays(-3);
        returnedItem.CheckoutDate = returnedItem.StartDate;
        returnedItem.ReturnDate = Today.AddDays(-2);
        returnedItem.FinalBaseCost = 60m;
        returnedItem.FinalLateFee = 30m;
        returnedItem.DamageFee = 15m;

        rental.RentalItems.Add(returnedItem);

        // Cancelled item: $0
        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Cancelled)
        );

        // Payments: $150
        // Refunds: $10
        // Net payments: $140
        rental.Payments.Add(CreatePayment(100m, 10m));
        rental.Payments.Add(CreatePayment(50m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(180m, result.BaseCost);
        Assert.Equal(60m, result.TotalLateFee);
        Assert.Equal(15m, result.TotalDamageFee);
        Assert.Equal(255m, result.TotalCost);

        Assert.Equal(150m, result.TotalPayments);
        Assert.Equal(10m, result.TotalRefunds);
        Assert.Equal(140m, result.NetPayments);

        Assert.Equal(115m, result.OutstandingBalance);
        Assert.Equal(0m, result.RefundDue);

        Assert.Equal(
            RentalPaymentStatus.PartiallyPaid,
            result.PaymentStatus
        );

        Assert.False(result.IsFinalized);
    }

    [Fact]
    public void CalculateFinancialSummary_AllItemsResolved_IsFinalized()
    {
        var rental = CreateRental();

        var returnedItem = CreateItem(RentalItemStatus.Returned);

        returnedItem.StartDate = Today.AddDays(-3);
        returnedItem.DueDate = Today.AddDays(-1);
        returnedItem.CheckoutDate = returnedItem.StartDate;
        returnedItem.ReturnDate = returnedItem.DueDate;
        returnedItem.FinalBaseCost = 60m;
        returnedItem.FinalLateFee = 0m;

        rental.RentalItems.Add(returnedItem);

        rental.RentalItems.Add(
            CreateItem(RentalItemStatus.Cancelled)
        );

        rental.Payments.Add(CreatePayment(60m));

        var result = _service.CalculateFinancialSummary(
            rental,
            Today
        );

        Assert.Equal(60m, result.TotalCost);
        Assert.Equal(0m, result.OutstandingBalance);
        Assert.Equal(RentalPaymentStatus.Paid, result.PaymentStatus);
        Assert.True(result.IsFinalized);
    }
}
