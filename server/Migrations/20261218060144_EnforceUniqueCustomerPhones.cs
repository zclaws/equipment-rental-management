using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace server.Migrations
{
    /// <inheritdoc />
    public partial class EnforceUniqueCustomerPhones : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Normalize existing Canadian phone numbers.
            migrationBuilder.Sql(
                """
                UPDATE "Customers"
                SET "Phone" = '+1' ||
                    REGEXP_REPLACE("Phone", '[^0-9]', '', 'g')
                WHERE "Phone" ~ '^[0-9]{3}-[0-9]{3}-[0-9]{4}$';
                """
            );

            migrationBuilder.CreateIndex(
                name: "IX_Customers_UniquePhone",
                table: "Customers",
                column: "Phone",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Customers_UniquePhone",
                table: "Customers");
        }
    }
}