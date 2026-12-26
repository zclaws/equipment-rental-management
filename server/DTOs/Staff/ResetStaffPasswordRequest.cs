using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Staff;

public class ResetStaffPasswordRequest
{
    [Required]
    [MinLength(12)]
    [MaxLength(128)]
    public string NewPassword { get; set; } = string.Empty;
}