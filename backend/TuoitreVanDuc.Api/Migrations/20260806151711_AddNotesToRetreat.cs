using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddNotesToRetreat : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Notes",
                table: "Retreats",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Notes",
                table: "Retreats");
        }
    }
}
