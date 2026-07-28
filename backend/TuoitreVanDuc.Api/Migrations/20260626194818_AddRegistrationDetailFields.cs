using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddRegistrationDetailFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "BirthYear",
                table: "RetreatRegistrations",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "BorrowAoTrang",
                table: "RetreatRegistrations",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "DharmaName",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EmergencyPhone",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Gender",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "IdentityCard",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<Guid>(
                name: "ReferralRegistrationId",
                table: "RetreatRegistrations",
                type: "uniqueidentifier",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BirthYear",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "BorrowAoTrang",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "DharmaName",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "EmergencyPhone",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "Gender",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "IdentityCard",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "ReferralRegistrationId",
                table: "RetreatRegistrations");
        }
    }
}
