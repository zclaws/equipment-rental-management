using System.ComponentModel.DataAnnotations;

namespace server.DTOs;

public class CustomerStatusRequest
{
    [Required]
    public bool? IsActive { get; set; }
}