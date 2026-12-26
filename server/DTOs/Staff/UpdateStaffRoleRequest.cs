using System.ComponentModel.DataAnnotations;
using server.Enums;

namespace server.DTOs.Staff;

public class UpdateStaffRoleRequest
{
    [Required]
    [EnumDataType(typeof(UserRole))]
    public UserRole? Role { get; set; }
}