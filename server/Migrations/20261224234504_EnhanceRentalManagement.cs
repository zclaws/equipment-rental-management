using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace server.Migrations
{
    /// <inheritdoc />
    public partial class EnhanceRentalManagement : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RentalItems_EquipmentUnitId",
                table: "RentalItems");

            migrationBuilder.AddColumn<DateTime>(
                name: "CancelledAt",
                table: "Rentals",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CompletedAt",
                table: "Rentals",
                type: "timestamp with time zone",
                nullable: true);

           migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Rentals",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "Notes",
                table: "Rentals",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Rentals",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.AlterColumn<string>(
                name: "ReturnNotes",
                table: "RentalItems",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AlterColumn<decimal>(
                name: "DailyPrice",
                table: "RentalItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(10,2)",
                oldPrecision: 10,
                oldScale: 2);

            migrationBuilder.AddColumn<string>(
                name: "CancellationNotes",
                table: "RentalItems",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CancellationReason",
                table: "RentalItems",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CancelledAt",
                table: "RentalItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CheckoutNotes",
                table: "RentalItems",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "RentalItems",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.AddColumn<decimal>(
                name: "DamageFee",
                table: "RentalItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "DamageFeeReason",
                table: "RentalItems",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "FinalBaseCost",
                table: "RentalItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "FinalLateFee",
                table: "RentalItems",
                type: "numeric(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "LateFeeMultiplier",
                table: "RentalItems",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: false);

            migrationBuilder.AddColumn<bool>(
                name: "MaintenanceRequiredOnReturn",
                table: "RentalItems",
                type: "boolean",
                nullable: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "RentalItems",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.CreateTable(
                name: "RentalItemExtensions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RentalItemId = table.Column<int>(type: "integer", nullable: false),
                    PreviousDueDate = table.Column<DateOnly>(type: "date", nullable: false),
                    NewDueDate = table.Column<DateOnly>(type: "date", nullable: false),
                    ExtensionDate = table.Column<DateOnly>(type: "date", nullable: false),
                    OverdueDaysBeforeExtension = table.Column<int>(type: "integer", nullable: false),
                    LateSurcharge = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    Reason = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ExtendedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RentalItemExtensions", x => x.Id);
                    table.CheckConstraint("CK_RentalItemExtensions_DueDate", "\"NewDueDate\" > \"PreviousDueDate\"");
                    table.CheckConstraint("CK_RentalItemExtensions_LateSurcharge", "\"LateSurcharge\" >= 0");
                    table.CheckConstraint("CK_RentalItemExtensions_OverdueDays", "\"OverdueDaysBeforeExtension\" >= 0");
                    table.ForeignKey(
                        name: "FK_RentalItemExtensions_RentalItems_RentalItemId",
                        column: x => x.RentalItemId,
                        principalTable: "RentalItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RentalPayments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RentalId = table.Column<int>(type: "integer", nullable: false),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    Method = table.Column<string>(type: "text", nullable: false),
                    Notes = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    PaidAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RentalPayments", x => x.Id);
                    table.CheckConstraint("CK_RentalPayments_Amount", "\"Amount\" > 0");
                    table.ForeignKey(
                        name: "FK_RentalPayments_Rentals_RentalId",
                        column: x => x.RentalId,
                        principalTable: "Rentals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RentalRefunds",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    RentalPaymentId = table.Column<int>(type: "integer", nullable: false),
                    Amount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    Method = table.Column<string>(type: "text", nullable: false),
                    Reason = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    RefundedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RentalRefunds", x => x.Id);
                    table.CheckConstraint("CK_RentalRefunds_Amount", "\"Amount\" > 0");
                    table.ForeignKey(
                        name: "FK_RentalRefunds_RentalPayments_RentalPaymentId",
                        column: x => x.RentalPaymentId,
                        principalTable: "RentalPayments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Rentals_CreatedAt",
                table: "Rentals",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Rentals_Status",
                table: "Rentals",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_RentalItems_Availability",
                table: "RentalItems",
                columns: new[] { "EquipmentUnitId", "Status", "StartDate", "DueDate" });

            migrationBuilder.CreateIndex(
                name: "IX_RentalItems_Status_DueDate",
                table: "RentalItems",
                columns: new[] { "Status", "DueDate" });

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_CheckoutDate",
                table: "RentalItems",
                sql: "\"CheckoutDate\" IS NULL OR (\"CheckoutDate\" >= \"StartDate\" AND \"CheckoutDate\" <= \"DueDate\")");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_DailyPrice",
                table: "RentalItems",
                sql: "\"DailyPrice\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_DamageFee",
                table: "RentalItems",
                sql: "\"DamageFee\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_DateRange",
                table: "RentalItems",
                sql: "\"DueDate\" >= \"StartDate\"");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_LateFeeMultiplier",
                table: "RentalItems",
                sql: "\"LateFeeMultiplier\" >= 1");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RentalItems_ReturnDate",
                table: "RentalItems",
                sql: "\"ReturnDate\" IS NULL OR (\"CheckoutDate\" IS NOT NULL AND \"ReturnDate\" >= \"CheckoutDate\")");

            migrationBuilder.CreateIndex(
                name: "IX_RentalItemExtensions_Item_ExtendedAt",
                table: "RentalItemExtensions",
                columns: new[] { "RentalItemId", "ExtendedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_RentalPayments_Rental_PaidAt",
                table: "RentalPayments",
                columns: new[] { "RentalId", "PaidAt" });

            migrationBuilder.CreateIndex(
                name: "IX_RentalRefunds_Payment_RefundedAt",
                table: "RentalRefunds",
                columns: new[] { "RentalPaymentId", "RefundedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "RentalItemExtensions");

            migrationBuilder.DropTable(
                name: "RentalRefunds");

            migrationBuilder.DropTable(
                name: "RentalPayments");

            migrationBuilder.DropIndex(
                name: "IX_Rentals_CreatedAt",
                table: "Rentals");

            migrationBuilder.DropIndex(
                name: "IX_Rentals_Status",
                table: "Rentals");

            migrationBuilder.DropIndex(
                name: "IX_RentalItems_Availability",
                table: "RentalItems");

            migrationBuilder.DropIndex(
                name: "IX_RentalItems_Status_DueDate",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_CheckoutDate",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_DailyPrice",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_DamageFee",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_DateRange",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_LateFeeMultiplier",
                table: "RentalItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RentalItems_ReturnDate",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "CancelledAt",
                table: "Rentals");

            migrationBuilder.DropColumn(
                name: "CompletedAt",
                table: "Rentals");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Rentals");

            migrationBuilder.DropColumn(
                name: "Notes",
                table: "Rentals");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Rentals");

            migrationBuilder.DropColumn(
                name: "CancellationNotes",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "CancellationReason",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "CancelledAt",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "CheckoutNotes",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "DamageFee",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "DamageFeeReason",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "FinalBaseCost",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "FinalLateFee",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "LateFeeMultiplier",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "MaintenanceRequiredOnReturn",
                table: "RentalItems");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "RentalItems");

            migrationBuilder.AlterColumn<string>(
                name: "ReturnNotes",
                table: "RentalItems",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "character varying(1000)",
                oldMaxLength: 1000,
                oldNullable: true);

            migrationBuilder.AlterColumn<decimal>(
                name: "DailyPrice",
                table: "RentalItems",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "numeric(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.CreateIndex(
                name: "IX_RentalItems_EquipmentUnitId",
                table: "RentalItems",
                column: "EquipmentUnitId");
        }
    }
}
