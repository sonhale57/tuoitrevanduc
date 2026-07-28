using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddRetreatIsActive : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Retreats",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Retreats");
        }
    }
}
