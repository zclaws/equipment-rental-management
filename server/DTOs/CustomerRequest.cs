using System.ComponentModel.DataAnnotations;
using server.Helpers;

namespace server.DTOs;

public class CustomerRequest : IValidatableObject
{
    [Required]
    [StringLength(100)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string LastName { get; set; } = string.Empty;

    [StringLength(254)]
    public string? Email { get; set; }

    [StringLength(30)]
    public string? Phone { get; set; }

    [StringLength(2000)]
    public string? Notes { get; set; }

    public IEnumerable<ValidationResult> Validate(
        ValidationContext validationContext)
    {
        var email = Email?.Trim();
        var phone = Phone?.Trim();

        if (string.IsNullOrWhiteSpace(email) &&
            string.IsNullOrWhiteSpace(phone))
        {
            yield return new ValidationResult(
                "At least one contact method is required.",
                new[] { nameof(Email), nameof(Phone) }
            );
        }

        if (!string.IsNullOrWhiteSpace(email) &&
            !new EmailAddressAttribute().IsValid(email))
        {
            yield return new ValidationResult(
                "Please provide a valid email address.",
                new[] { nameof(Email) }
            );
        }

        if (!PhoneNumberHelper.TryNormalize(phone, out _))
        {
            yield return new ValidationResult(
                "Please provide a valid phone number without an extension.",
                new[] { nameof(Phone) }
            );
        }
    }
}