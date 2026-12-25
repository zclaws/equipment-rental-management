using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Payments;

public class RentalRefundRequest
{
    [Range(typeof(decimal), "0.01", "9999999999999999.99")]
    public decimal Amount { get; set; }

    [Required]
    public PaymentMethod? Method { get; set; }

    [Required]
    [StringLength(1000)]
    public string Reason { get; set; } = string.Empty;
}