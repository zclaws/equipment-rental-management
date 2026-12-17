using System.ComponentModel.DataAnnotations;

namespace server.DTOs;

public class RentalRequest
{
    [Range(1, int.MaxValue)]
    public int CustomerId { get; set; }
}