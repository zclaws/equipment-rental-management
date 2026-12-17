using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace server.Migrations
{
    /// <inheritdoc />
    public partial class AddPerEquipmentUnitNumber : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EquipmentUnits_EquipmentId",
                table: "EquipmentUnits");

            migrationBuilder.AddColumn<int>(
                name: "UnitNumber",
                table: "EquipmentUnits",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Assign sequential unit numbers within each equipment.
            migrationBuilder.Sql("""
                WITH numbered_units AS (
                    SELECT
                        "Id",
                        ROW_NUMBER() OVER (
                            PARTITION BY "EquipmentId"
                            ORDER BY "Id"
                        )::integer AS unit_number
                    FROM "EquipmentUnits"
                )
                UPDATE "EquipmentUnits" AS unit
                SET "UnitNumber" = numbered.unit_number
                FROM numbered_units AS numbered
                WHERE unit."Id" = numbered."Id";
                """);

            // Temporarily replace asset tags to avoid unique conflicts.
            migrationBuilder.Sql("""
                UPDATE "EquipmentUnits"
                SET "AssetTag" = 'MIGRATION-TEMP-' || "Id"::text;
                """);

            // Generate asset tags using per-equipment unit numbers.
            migrationBuilder.Sql("""
                UPDATE "EquipmentUnits"
                SET "AssetTag" =
                    'EQ-' ||
                    LPAD(
                        "EquipmentId"::text,
                        GREATEST(4, LENGTH("EquipmentId"::text)),
                        '0'
                    ) ||
                    '-' ||
                    LPAD(
                        "UnitNumber"::text,
                        GREATEST(3, LENGTH("UnitNumber"::text)),
                        '0'
                    );
                """);

            migrationBuilder.CreateIndex(
                name: "IX_EquipmentUnits_EquipmentId_UnitNumber",
                table: "EquipmentUnits",
                columns: new[] { "EquipmentId", "UnitNumber" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EquipmentUnits_EquipmentId_UnitNumber",
                table: "EquipmentUnits");

            // Temporarily replace asset tags to avoid unique conflicts.
            migrationBuilder.Sql("""
                UPDATE "EquipmentUnits"
                SET "AssetTag" = 'MIGRATION-TEMP-' || "Id"::text;
                """);

            // Restore the original global ID numbering format.
            migrationBuilder.Sql("""
                UPDATE "EquipmentUnits"
                SET "AssetTag" =
                    'EQ-' ||
                    LPAD(
                        "EquipmentId"::text,
                        GREATEST(4, LENGTH("EquipmentId"::text)),
                        '0'
                    ) ||
                    '-' ||
                    LPAD(
                        "Id"::text,
                        GREATEST(3, LENGTH("Id"::text)),
                        '0'
                    );
                """);

            migrationBuilder.DropColumn(
                name: "UnitNumber",
                table: "EquipmentUnits");

            migrationBuilder.CreateIndex(
                name: "IX_EquipmentUnits_EquipmentId",
                table: "EquipmentUnits",
                column: "EquipmentId");
        }
    }
}