using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddRetreatRegistrationNumber : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "RegistrationNumber",
                table: "RetreatRegistrations",
                type: "int",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RegistrationNumber",
                table: "RetreatRegistrations");
        }
    }
}
