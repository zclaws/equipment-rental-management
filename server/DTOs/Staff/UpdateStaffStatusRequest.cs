using System.ComponentModel.DataAnnotations;

namespace server.DTOs.Staff;

public class UpdateStaffStatusRequest
{
    [Required]
    public bool? IsActive { get; set; }
}