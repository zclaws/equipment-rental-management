namespace server.Models;

public class Rental
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public Customer? Customer { get; set; }

    public string Status { get; set; } = "Active";

    public ICollection<RentalItem> RentalItems { get; set; } = new List<RentalItem>();
}