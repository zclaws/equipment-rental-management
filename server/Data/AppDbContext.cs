using Microsoft.EntityFrameworkCore;
using server.Models;

namespace server.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    // =========================
    // DbSets
    // =========================

    public DbSet<Category> Categories { get; set; }
    public DbSet<Equipment> Equipment { get; set; }
    public DbSet<EquipmentUnit> EquipmentUnits { get; set; }
    public DbSet<Customer> Customers { get; set; }
    public DbSet<Rental> Rentals { get; set; }
    public DbSet<RentalItem> RentalItems { get; set; }
    public DbSet<RentalItemExtension> RentalItemExtensions { get; set; }
    public DbSet<RentalPayment> RentalPayments { get; set; }
    public DbSet<RentalRefund> RentalRefunds { get; set; }
    public DbSet<User> Users { get; set; }
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // =========================
        // User configurations
        // =========================

        modelBuilder.Entity<User>()
            .Property(u => u.Username)
            .HasMaxLength(50)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.NormalizedUsername)
            .HasMaxLength(50)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.PasswordHash)
            .HasMaxLength(500)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.FirstName)
            .HasMaxLength(100)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.LastName)
            .HasMaxLength(100)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.Role)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        modelBuilder.Entity<User>()
            .Property(u => u.IsActive)
            .HasDefaultValue(true);

        // Unique normalized username
        modelBuilder.Entity<User>()
            .HasIndex(u => u.NormalizedUsername)
            .IsUnique()
            .HasDatabaseName("IX_Users_UniqueNormalizedUsername");

        // Timestamp configurations
        modelBuilder.Entity<User>()
            .Property(u => u.CreatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<User>()
            .Property(u => u.UpdatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<User>()
            .Property(u => u.LastLoginAt)
            .HasColumnType("timestamp with time zone");

        // User check constraints
        modelBuilder.Entity<User>()
            .ToTable(t =>
            {
                t.HasCheckConstraint(
                    "CK_Users_UsernameRequired",
                    "BTRIM(\"Username\") <> ''");

                t.HasCheckConstraint(
                    "CK_Users_NormalizedUsernameRequired",
                    "BTRIM(\"NormalizedUsername\") <> ''");

                t.HasCheckConstraint(
                    "CK_Users_PasswordHashRequired",
                    "BTRIM(\"PasswordHash\") <> ''");

                t.HasCheckConstraint(
                    "CK_Users_ValidRole",
                    "\"Role\" IN ('Staff', 'Admin')");
            });

        modelBuilder.Entity<User>()
            .Property(u => u.AuthVersion)
            .HasDefaultValue(1)
            .IsRequired();
            
        // =========================
        // Relationships
        // =========================

        // Category -> Equipment
        modelBuilder.Entity<Equipment>()
            .HasOne(e => e.Category)
            .WithMany(c => c.Equipment)
            .HasForeignKey(e => e.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        // Equipment -> EquipmentUnits
        modelBuilder.Entity<EquipmentUnit>()
            .HasOne(eu => eu.Equipment)
            .WithMany(e => e.EquipmentUnits)
            .HasForeignKey(eu => eu.EquipmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Customer -> Rentals
        modelBuilder.Entity<Rental>()
            .HasOne(r => r.Customer)
            .WithMany(c => c.Rentals)
            .HasForeignKey(r => r.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        // Rental -> RentalItems
        modelBuilder.Entity<RentalItem>()
            .HasOne(ri => ri.Rental)
            .WithMany(r => r.RentalItems)
            .HasForeignKey(ri => ri.RentalId)
            .OnDelete(DeleteBehavior.Restrict);

        // EquipmentUnit -> RentalItems
        modelBuilder.Entity<RentalItem>()
            .HasOne(ri => ri.EquipmentUnit)
            .WithMany(eu => eu.RentalItems)
            .HasForeignKey(ri => ri.EquipmentUnitId)
            .OnDelete(DeleteBehavior.Restrict);

        // RentalItem -> RentalItemExtensions
        modelBuilder.Entity<RentalItemExtension>()
            .HasOne(rie => rie.RentalItem)
            .WithMany(ri => ri.Extensions)
            .HasForeignKey(rie => rie.RentalItemId)
            .OnDelete(DeleteBehavior.Restrict);

        // Rental -> RentalPayments
        modelBuilder.Entity<RentalPayment>()
            .HasOne(rp => rp.Rental)
            .WithMany(r => r.Payments)
            .HasForeignKey(rp => rp.RentalId)
            .OnDelete(DeleteBehavior.Restrict);

        // RentalPayment -> RentalRefunds
        modelBuilder.Entity<RentalRefund>()
            .HasOne(rr => rr.RentalPayment)
            .WithMany(rp => rp.Refunds)
            .HasForeignKey(rr => rr.RentalPaymentId)
            .OnDelete(DeleteBehavior.Restrict);

        // =========================
        // Indexes
        // =========================

        // Unique equipment unit asset tag
        modelBuilder.Entity<EquipmentUnit>()
            .HasIndex(eu => eu.AssetTag)
            .IsUnique();

        // Unique unit number within each equipment type
        modelBuilder.Entity<EquipmentUnit>()
            .HasIndex(eu => new
            {
                eu.EquipmentId,
                eu.UnitNumber
            })
            .IsUnique()
            .HasDatabaseName("IX_EquipmentUnits_EquipmentId_UnitNumber");

        // Only one active rental per customer
        modelBuilder.Entity<Rental>()
            .HasIndex(r => r.CustomerId)
            .IsUnique()
            .HasFilter("\"Status\" = 'Active'")
            .HasDatabaseName("IX_Rentals_OneActivePerCustomer");

        // Rental status
        modelBuilder.Entity<Rental>()
            .HasIndex(r => r.Status)
            .HasDatabaseName("IX_Rentals_Status");

        // Rental creation date
        modelBuilder.Entity<Rental>()
            .HasIndex(r => r.CreatedAt)
            .HasDatabaseName("IX_Rentals_CreatedAt");

        // Rental item availability
        modelBuilder.Entity<RentalItem>()
            .HasIndex(ri => new
            {
                ri.EquipmentUnitId,
                ri.Status,
                ri.StartDate,
                ri.DueDate
            })
            .HasDatabaseName("IX_RentalItems_Availability");

        // Overdue items and expired reservations
        modelBuilder.Entity<RentalItem>()
            .HasIndex(ri => new
            {
                ri.Status,
                ri.DueDate
            })
            .HasDatabaseName("IX_RentalItems_Status_DueDate");

        // Rental item extension history
        modelBuilder.Entity<RentalItemExtension>()
            .HasIndex(rie => new
            {
                rie.RentalItemId,
                rie.ExtendedAt
            })
            .HasDatabaseName("IX_RentalItemExtensions_Item_ExtendedAt");

        // Rental payment history
        modelBuilder.Entity<RentalPayment>()
            .HasIndex(rp => new
            {
                rp.RentalId,
                rp.PaidAt
            })
            .HasDatabaseName("IX_RentalPayments_Rental_PaidAt");

        // Rental refund history
        modelBuilder.Entity<RentalRefund>()
            .HasIndex(rr => new
            {
                rr.RentalPaymentId,
                rr.RefundedAt
            })
            .HasDatabaseName("IX_RentalRefunds_Payment_RefundedAt");

        // =========================
        // Monetary precision
        // =========================

        // Equipment
        modelBuilder.Entity<Equipment>()
            .Property(e => e.DailyPrice)
            .HasPrecision(10, 2);

        // EquipmentUnit
        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.PurchasePrice)
            .HasPrecision(10, 2);

        // RentalItem
        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.DailyPrice)
            .HasPrecision(18, 2);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.LateFeeMultiplier)
            .HasPrecision(5, 2);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.DamageFee)
            .HasPrecision(18, 2);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.FinalBaseCost)
            .HasPrecision(18, 2);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.FinalLateFee)
            .HasPrecision(18, 2);

        // RentalItemExtension
        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.LateSurcharge)
            .HasPrecision(18, 2);

        // RentalPayment
        modelBuilder.Entity<RentalPayment>()
            .Property(rp => rp.Amount)
            .HasPrecision(18, 2);

        // RentalRefund
        modelBuilder.Entity<RentalRefund>()
            .Property(rr => rr.Amount)
            .HasPrecision(18, 2);

        // =========================
        // Enum conversions
        // =========================

        // EquipmentUnit
        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.Status)
            .HasConversion<string>();

        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.Condition)
            .HasConversion<string>();

        // Rental
        modelBuilder.Entity<Rental>()
            .Property(r => r.Status)
            .HasConversion<string>();

        // RentalItem
        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.Status)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CheckoutCondition)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.ReturnCondition)
            .HasConversion<string>();

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CancellationReason)
            .HasConversion<string>();

        // RentalPayment
        modelBuilder.Entity<RentalPayment>()
            .Property(rp => rp.Method)
            .HasConversion<string>();

        // RentalRefund
        modelBuilder.Entity<RentalRefund>()
            .Property(rr => rr.Method)
            .HasConversion<string>();

        // =========================
        // Date configurations
        // =========================

        // EquipmentUnit
        modelBuilder.Entity<EquipmentUnit>()
            .Property(eu => eu.PurchaseDate)
            .HasColumnType("date");

        // RentalItem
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

        // RentalItemExtension
        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.PreviousDueDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.NewDueDate)
            .HasColumnType("date");

        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.ExtensionDate)
            .HasColumnType("date");

        // =========================
        // Timestamp configurations
        // =========================

        // Rental
        modelBuilder.Entity<Rental>()
            .Property(r => r.CreatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<Rental>()
            .Property(r => r.UpdatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<Rental>()
            .Property(r => r.CompletedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<Rental>()
            .Property(r => r.CancelledAt)
            .HasColumnType("timestamp with time zone");

        // RentalItem
        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CreatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.UpdatedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CancelledAt)
            .HasColumnType("timestamp with time zone");

        // RentalItemExtension
        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.ExtendedAt)
            .HasColumnType("timestamp with time zone");

        // RentalPayment
        modelBuilder.Entity<RentalPayment>()
            .Property(rp => rp.PaidAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<RentalPayment>()
            .Property(rp => rp.CreatedAt)
            .HasColumnType("timestamp with time zone");

        // RentalRefund
        modelBuilder.Entity<RentalRefund>()
            .Property(rr => rr.RefundedAt)
            .HasColumnType("timestamp with time zone");

        modelBuilder.Entity<RentalRefund>()
            .Property(rr => rr.CreatedAt)
            .HasColumnType("timestamp with time zone");

        // =========================
        // Category configurations
        // =========================

        modelBuilder.Entity<Category>()
            .Property(c => c.Name)
            .HasMaxLength(100)
            .UseCollation("category_name_ci");

        modelBuilder.Entity<Category>()
            .Property(c => c.Description)
            .HasMaxLength(500);

        // Case-insensitive category names
        modelBuilder.HasCollation(
            "category_name_ci",
            locale: "und-u-ks-level2",
            provider: "icu",
            deterministic: false);

        // Unique category name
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

        // Customers are eligible by default
        modelBuilder.Entity<Customer>()
            .Property(c => c.IsActive)
            .HasDefaultValue(true);

        // Case-insensitive customer email
        modelBuilder.HasCollation(
            "customer_email_ci",
            locale: "und-u-ks-level2",
            provider: "icu",
            deterministic: false);

        // Unique customer email
        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Email)
            .IsUnique()
            .HasDatabaseName("IX_Customers_UniqueEmail");

        // Unique customer phone number
        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Phone)
            .IsUnique()
            .HasDatabaseName("IX_Customers_UniquePhone");

        // At least one contact method is required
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

        // =========================
        // Rental text configurations
        // =========================

        // Rental
        modelBuilder.Entity<Rental>()
            .Property(r => r.Notes)
            .HasMaxLength(2000);

        // RentalItem
        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CheckoutNotes)
            .HasMaxLength(1000);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.ReturnNotes)
            .HasMaxLength(1000);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.DamageFeeReason)
            .HasMaxLength(1000);

        modelBuilder.Entity<RentalItem>()
            .Property(ri => ri.CancellationNotes)
            .HasMaxLength(1000);

        // RentalItemExtension
        modelBuilder.Entity<RentalItemExtension>()
            .Property(rie => rie.Reason)
            .HasMaxLength(1000);

        // RentalPayment
        modelBuilder.Entity<RentalPayment>()
            .Property(rp => rp.Notes)
            .HasMaxLength(1000);

        // RentalRefund
        modelBuilder.Entity<RentalRefund>()
            .Property(rr => rr.Reason)
            .HasMaxLength(1000)
            .IsRequired();

        // =========================
        // Rental check constraints
        // =========================

        // RentalItem
        modelBuilder.Entity<RentalItem>()
            .ToTable(t =>
            {
                t.HasCheckConstraint(
                    "CK_RentalItems_DateRange",
                    "\"DueDate\" >= \"StartDate\"");

                t.HasCheckConstraint(
                    "CK_RentalItems_CheckoutDate",
                    "\"CheckoutDate\" IS NULL OR " +
                    "(\"CheckoutDate\" >= \"StartDate\" AND " +
                    "\"CheckoutDate\" <= \"DueDate\")");

                t.HasCheckConstraint(
                    "CK_RentalItems_ReturnDate",
                    "\"ReturnDate\" IS NULL OR " +
                    "(\"CheckoutDate\" IS NOT NULL AND " +
                    "\"ReturnDate\" >= \"CheckoutDate\")");

                t.HasCheckConstraint(
                    "CK_RentalItems_DailyPrice",
                    "\"DailyPrice\" >= 0");

                t.HasCheckConstraint(
                    "CK_RentalItems_LateFeeMultiplier",
                    "\"LateFeeMultiplier\" >= 1");

                t.HasCheckConstraint(
                    "CK_RentalItems_DamageFee",
                    "\"DamageFee\" >= 0");
            });

        // RentalItemExtension
        modelBuilder.Entity<RentalItemExtension>()
            .ToTable(t =>
            {
                t.HasCheckConstraint(
                    "CK_RentalItemExtensions_DueDate",
                    "\"NewDueDate\" > \"PreviousDueDate\"");

                t.HasCheckConstraint(
                    "CK_RentalItemExtensions_OverdueDays",
                    "\"OverdueDaysBeforeExtension\" >= 0");

                t.HasCheckConstraint(
                    "CK_RentalItemExtensions_LateSurcharge",
                    "\"LateSurcharge\" >= 0");
            });

        // RentalPayment
        modelBuilder.Entity<RentalPayment>()
            .ToTable(t =>
            {
                t.HasCheckConstraint(
                    "CK_RentalPayments_Amount",
                    "\"Amount\" > 0");
            });

        // RentalRefund
        modelBuilder.Entity<RentalRefund>()
            .ToTable(t =>
            {
                t.HasCheckConstraint(
                    "CK_RentalRefunds_Amount",
                    "\"Amount\" > 0");
            });
    }
}
