using System.ComponentModel.DataAnnotations;
using server.Services;

namespace server.DTOs.Auth;

public class ChangePasswordRequest
{
    [Required]
    [MaxLength(PasswordValidator.MaxLength)]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [MinLength(PasswordValidator.MinLength)]
    [MaxLength(PasswordValidator.MaxLength)]
    public string NewPassword { get; set; } = string.Empty;
}