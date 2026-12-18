using Microsoft.EntityFrameworkCore;
using server.Models;

namespace server.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Category> Categories { get; set; }

    public DbSet<Equipment> Equipment { get; set; }

    public DbSet<EquipmentUnit> EquipmentUnits { get; set; }

    public DbSet<Customer> Customers { get; set; }

    public DbSet<Rental> Rentals { get; set; }

    public DbSet<RentalItem> RentalItems { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // =========================
        // Relationships
        // =========================

        // Category and Equipment
        modelBuilder.Entity<Equipment>()
            .HasOne(e => e.Category)
            .WithMany(c => c.Equipment)
            .HasForeignKey(e => e.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        // Equipment and EquipmentUnit
        modelBuilder.Entity<EquipmentUnit>()
            .HasOne(eu => eu.Equipment)
            .WithMany(e => e.EquipmentUnits)
            .HasForeignKey(eu => eu.EquipmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Customer and Rental
        modelBuilder.Entity<Rental>()
            .HasOne(r => r.Customer)
            .WithMany(c => c.Rentals)
            .HasForeignKey(r => r.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        // Rental and RentalItem
        modelBuilder.Entity<RentalItem>()
            .HasOne(ri => ri.Rental)
            .WithMany(r => r.RentalItems)
            .HasForeignKey(ri => ri.RentalId)
            .OnDelete(DeleteBehavior.Restrict);

        // EquipmentUnit and RentalItem
        modelBuilder.Entity<RentalItem>()
            .HasOne(ri => ri.EquipmentUnit)
            .WithMany(eu => eu.RentalItems)
            .HasForeignKey(ri => ri.EquipmentUnitId)
            .OnDelete(DeleteBehavior.Restrict);

        // =========================
        // Indexes
        // =========================

        // Unique equipment unit asset tag
        modelBuilder.Entity<EquipmentUnit>()
            .HasIndex(eu => eu.AssetTag)
            .IsUnique();

        modelBuilder.Entity<EquipmentUnit>()
            .HasIndex(u => new { u.EquipmentId, u.UnitNumber })
            .IsUnique()
            .HasDatabaseName("IX_EquipmentUnits_EquipmentId_UnitNumber");

        // Only one active rental per customer
        modelBuilder.Entity<Rental>()
            .HasIndex(r => r.CustomerId)
            .IsUnique()
            .HasFilter("\"Status\" = 'Active'")
            .HasDatabaseName("IX_Rentals_OneActivePerCustomer");

        // =========================
        // Price precision
        // =========================

        modelBuilder.Entity<Equipment>()
            .Property(e => e.DailyPrice)
            .HasPrecision(10, 2);

        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.PurchasePrice)
            .HasPrecision(10, 2);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.DailyPrice)
            .HasPrecision(10, 2);

        // =========================
        // Enum conversions
        // =========================

        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.Status)
            .HasConversion<string>();

        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.Condition)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.Status)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CheckoutCondition)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.ReturnCondition)
            .HasConversion<string>();

        // =========================
        // Date configurations
        // =========================

        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.PurchaseDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.StartDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.DueDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CheckoutDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.ReturnDate)
            .HasColumnType("date");

        modelBuilder.Entity<Category>()
            .Property(c => c.Name)
            .HasMaxLength(100)
            .UseCollation("category_name_ci");

        modelBuilder.Entity<Category>()
            .Property(c => c.Description)
            .HasMaxLength(500);

        modelBuilder.HasCollation(
            "category_name_ci",
            locale: "und-u-ks-level2",
            provider: "icu",
            deterministic: false);

        modelBuilder.Entity<Category>()
            .HasIndex(c => c.Name)
            .IsUnique()
            .HasDatabaseName("IX_Categories_UniqueName");

        // =========================
        // Customer configurations
        // =========================

        modelBuilder.Entity<Customer>()
            .Property(c => c.FirstName)
            .HasMaxLength(100);

        modelBuilder.Entity<Customer>()
            .Property(c => c.LastName)
            .HasMaxLength(100);

        modelBuilder.Entity<Customer>()
            .Property(c => c.Email)
            .HasMaxLength(254)
            .UseCollation("customer_email_ci");

        modelBuilder.Entity<Customer>()
            .Property(c => c.Phone)
            .HasMaxLength(30);

        modelBuilder.Entity<Customer>()
            .Property(c => c.Notes)
            .HasMaxLength(2000);

        modelBuilder.Entity<Customer>()
            .Property(c => c.IsActive)
            .HasDefaultValue(true);

        modelBuilder.HasCollation(
            "customer_email_ci",
            locale: "und-u-ks-level2",
            provider: "icu",
            deterministic: false);

        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Email)
            .IsUnique()
            .HasDatabaseName("IX_Customers_UniqueEmail");

        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Phone)
            .IsUnique()
            .HasDatabaseName("IX_Customers_UniquePhone");

        modelBuilder.Entity<Customer>()
            .ToTable(t => t.HasCheckConstraint(
                "CK_Customers_ContactRequired",
                """
                    (
                        NULLIF(BTRIM("Email"), '') IS NOT NULL
                        OR
                        NULLIF(BTRIM("Phone"), '') IS NOT NULL
                    )
                    """
            ));
    }
}