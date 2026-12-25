using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Payments;

public class RentalPaymentRequest
{
    [Range(typeof(decimal), "0.01", "9999999999999999.99")]
    public decimal Amount { get; set; }

    [Required]
    public PaymentMethod? Method { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }
}