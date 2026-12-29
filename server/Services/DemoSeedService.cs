using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using server.Data;
using server.Enums;
using server.Models;

namespace server.Services;

public partial class DemoSeedService
{
    private const string DemoDatabaseName =
        "equipment_rental_demo";

    private readonly AppDbContext _context;
    private readonly EquipmentUnitService _equipmentUnitService;
    private readonly BusinessDateProvider _businessDateProvider;
    private readonly RentalPricingService _rentalPricingService;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly ILogger<DemoSeedService> _logger;

    public DemoSeedService(
    AppDbContext context,
    EquipmentUnitService equipmentUnitService,
    BusinessDateProvider businessDateProvider,
    RentalPricingService rentalPricingService,
    IPasswordHasher<User> passwordHasher,
    ILogger<DemoSeedService> logger)
    {
        _context = context;
        _equipmentUnitService = equipmentUnitService;
        _businessDateProvider = businessDateProvider;
        _rentalPricingService = rentalPricingService;
        _passwordHasher = passwordHasher;
        _logger = logger;
    }

    public async Task SeedAsync()
    {
        EnsureDemoDatabase();

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable);

        if (await _context.Categories.AnyAsync() ||
            await _context.Equipment.AnyAsync() ||
            await _context.EquipmentUnits.AnyAsync() ||
            await _context.Customers.AnyAsync() ||
            await _context.Rentals.AnyAsync() ||
            await _context.RentalItems.AnyAsync() ||
            await _context.RentalItemExtensions.AnyAsync() ||
            await _context.RentalPayments.AnyAsync() ||
            await _context.RentalRefunds.AnyAsync())
        {
            throw new InvalidOperationException(
                "Demo seeding requires an empty operational database.");
        }

        await SeedEquipmentAsync();
        await SeedCustomersAsync();
        await SeedRentalsAsync();
        await SeedStaffAsync();

        await transaction.CommitAsync();

        _logger.LogInformation(
            "Demonstration data created successfully.");
    }

    public async Task RefreshAsync()
    {
        EnsureDemoDatabase();

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable);

        if (!await _context.EquipmentUnits.AnyAsync() ||
            !await _context.Customers.AnyAsync())
        {
            throw new InvalidOperationException(
                "Demo inventory and customers must exist before refreshing rentals.");
        }

        // =========================
        // Remove existing transactions
        // =========================

        await _context.RentalRefunds.ExecuteDeleteAsync();
        await _context.RentalPayments.ExecuteDeleteAsync();
        await _context.RentalItemExtensions.ExecuteDeleteAsync();
        await _context.RentalItems.ExecuteDeleteAsync();
        await _context.Rentals.ExecuteDeleteAsync();

        // =========================
        // Restore rented equipment
        // =========================

        var now = _businessDateProvider.GetUtcNow();

        await _context.EquipmentUnits
            .Where(unit =>
                unit.Status == EquipmentUnitStatus.Rented)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(
                    unit => unit.Status,
                    EquipmentUnitStatus.Available)
                .SetProperty(
                    unit => unit.UpdatedAt,
                    now));

        _context.ChangeTracker.Clear();

        // =========================
        // Regenerate rental data
        // =========================

        await SeedRentalsAsync();
        await SeedStaffAsync();

        await transaction.CommitAsync();

        _logger.LogInformation(
            "Demonstration rental data refreshed successfully.");
    }

    private void EnsureDemoDatabase()
    {
        var databaseName =
            _context.Database.GetDbConnection().Database;

        if (!string.Equals(
                databaseName,
                DemoDatabaseName,
                StringComparison.Ordinal))
        {
            throw new InvalidOperationException(
                "Demo seeding is only permitted on " +
                DemoDatabaseName + ".");
        }
    }

    private async Task SeedEquipmentAsync()
    {
        var categories = new List<Category>
        {
            new()
            {
                Name = "Camping",
                Description = "Equipment for outdoor camping trips."
            },
            new()
            {
                Name = "Hiking",
                Description = "Equipment for hiking and backpacking."
            },
            new()
            {
                Name = "Water Sports",
                Description = "Equipment for recreational water activities."
            },
            new()
            {
                Name = "Cycling",
                Description = "Bicycles and cycling accessories."
            },
            new()
            {
                Name = "Winter Sports",
                Description = "Equipment for winter outdoor activities."
            }
        };

        _context.Categories.AddRange(categories);

        await _context.SaveChangesAsync();

        var categoryIds = categories.ToDictionary(
            category => category.Name,
            category => category.Id);

        var equipmentData = new[]
        {
            new EquipmentSeed(
                "Camping", "2-Person Tent",
                25m, 5, 180m),

            new EquipmentSeed(
                "Camping", "4-Person Tent",
                40m, 4, 280m),

            new EquipmentSeed(
                "Camping", "Sleeping Bag",
                12m, 6, 90m),

            new EquipmentSeed(
                "Camping", "Camping Stove",
                15m, 3, 110m),

            new EquipmentSeed(
                "Hiking", "Hiking Backpack",
                18m, 4, 150m),

            new EquipmentSeed(
                "Hiking", "Trekking Poles",
                10m, 3, 65m),

            new EquipmentSeed(
                "Hiking", "Hiking GPS",
                20m, 2, 320m),

            new EquipmentSeed(
                "Water Sports", "Single Kayak",
                45m, 4, 650m),

            new EquipmentSeed(
                "Water Sports", "Tandem Kayak",
                65m, 2, 950m),

            new EquipmentSeed(
                "Water Sports", "Paddleboard",
                35m, 3, 480m),

            new EquipmentSeed(
                "Water Sports", "Life Jacket",
                8m, 5, 75m),

            new EquipmentSeed(
                "Cycling", "Mountain Bike",
                40m, 4, 850m),

            new EquipmentSeed(
                "Cycling", "Hybrid Bike",
                30m, 3, 600m),

            new EquipmentSeed(
                "Cycling", "Cycling Helmet",
                8m, 4, 60m),

            new EquipmentSeed(
                "Winter Sports", "Snowshoes",
                20m, 4, 180m),

            new EquipmentSeed(
                "Winter Sports", "Cross-Country Skis",
                35m, 3, 350m)
        };

        var today = _businessDateProvider.GetToday();
        var now = _businessDateProvider.GetUtcNow();

        foreach (var data in equipmentData)
        {
            var equipment = new Equipment
            {
                Name = data.Name,
                CategoryId = categoryIds[data.Category],
                DailyPrice = data.DailyPrice,
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now
            };

            _context.Equipment.Add(equipment);

            await _context.SaveChangesAsync();

            var units =
                await _equipmentUnitService.CreateUnitsAsync(
                    equipment.Id,
                    data.Quantity,
                    EquipmentCondition.Good,
                    today.AddMonths(-8),
                    data.PurchasePrice,
                    null);

            // Introduce realistic condition variations.
            for (int i = 0; i < units.Count; i++)
            {
                if (i == 0)
                {
                    units[i].Condition =
                        EquipmentCondition.Excellent;
                }
                else if (i == 2)
                {
                    units[i].Condition =
                        EquipmentCondition.Fair;
                }
            }

            // Selected equipment requires maintenance.
            if (data.Name is "Mountain Bike"
                or "Single Kayak"
                or "Camping Stove")
            {
                var unit = units.Last();

                unit.Condition = EquipmentCondition.Poor;
                unit.Status = EquipmentUnitStatus.Maintenance;
                unit.Notes = "Scheduled inspection and maintenance.";
            }

            await _context.SaveChangesAsync();
        }

        _logger.LogInformation(
            "Demo equipment categories and units created.");
    }

    private async Task SeedCustomersAsync()
    {
        var names = new (string FirstName, string LastName)[]
        {
            ("Emily", "Chen"),
            ("James", "Wilson"),
            ("Olivia", "Martin"),
            ("Noah", "Patel"),
            ("Charlotte", "Lee"),
            ("Liam", "Anderson"),
            ("Sophia", "Nguyen"),
            ("Benjamin", "Scott"),
            ("Amelia", "Brown"),
            ("Lucas", "Wong"),
            ("Isabella", "Taylor"),
            ("Ethan", "Campbell"),
            ("Mia", "Singh"),
            ("Alexander", "Clark"),
            ("Ava", "Thompson"),
            ("Daniel", "Kim"),
            ("Grace", "Robinson"),
            ("Henry", "Walker"),
            ("Chloe", "Lam"),
            ("William", "Young")
        };

        var now = _businessDateProvider.GetUtcNow();

        var customers = names.Select((name, index) =>
            new Customer
            {
                FirstName = name.FirstName,
                LastName = name.LastName,

                Email =
                    $"{name.FirstName}.{name.LastName}"
                        .ToLowerInvariant() + "@example.com",

                Phone = $"613555{100 + index:D4}",

                IsActive = index < 18,

                CreatedAt = now.AddDays(
                    -(index + 1) * 7),

                UpdatedAt = now
            }).ToList();

        _context.Customers.AddRange(customers);

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Created {Count} demo customers.",
            customers.Count);
    }

    private sealed record EquipmentSeed(
        string Category,
        string Name,
        decimal DailyPrice,
        int Quantity,
        decimal PurchasePrice);
}
