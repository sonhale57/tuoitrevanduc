using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class ExtractMemberEntity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BirthYear",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "DharmaName",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "EmergencyPhone",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "FullName",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "Gender",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "IdentityCard",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "PhoneNumber",
                table: "RetreatRegistrations");

            migrationBuilder.AddColumn<Guid>(
                name: "MemberId",
                table: "RetreatRegistrations",
                type: "uniqueidentifier",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateTable(
                name: "Members",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FullName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    DharmaName = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PhoneNumber = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    EmergencyPhone = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IdentityCard = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    Gender = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    BirthYear = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Members", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RetreatRegistrations_MemberId",
                table: "RetreatRegistrations",
                column: "MemberId");

            migrationBuilder.CreateIndex(
                name: "IX_Members_IdentityCard",
                table: "Members",
                column: "IdentityCard",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_RetreatRegistrations_Members_MemberId",
                table: "RetreatRegistrations",
                column: "MemberId",
                principalTable: "Members",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RetreatRegistrations_Members_MemberId",
                table: "RetreatRegistrations");

            migrationBuilder.DropTable(
                name: "Members");

            migrationBuilder.DropIndex(
                name: "IX_RetreatRegistrations_MemberId",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "MemberId",
                table: "RetreatRegistrations");

            migrationBuilder.AddColumn<int>(
                name: "BirthYear",
                table: "RetreatRegistrations",
                type: "int",
                nullable: false,
                defaultValue: 0);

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
                name: "FullName",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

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

            migrationBuilder.AddColumn<string>(
                name: "PhoneNumber",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }
    }
}
