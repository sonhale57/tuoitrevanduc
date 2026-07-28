using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddGranularPermissions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "CanCreate",
                table: "UserPermissions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "CanDelete",
                table: "UserPermissions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "CanRead",
                table: "UserPermissions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "CanUpdate",
                table: "UserPermissions",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CanCreate",
                table: "UserPermissions");

            migrationBuilder.DropColumn(
                name: "CanDelete",
                table: "UserPermissions");

            migrationBuilder.DropColumn(
                name: "CanRead",
                table: "UserPermissions");

            migrationBuilder.DropColumn(
                name: "CanUpdate",
                table: "UserPermissions");
        }
    }
}
