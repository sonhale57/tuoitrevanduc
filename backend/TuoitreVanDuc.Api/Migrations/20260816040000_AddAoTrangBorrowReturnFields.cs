using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

using TuoitreVanDuc.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace TuoitreVanDuc.Api.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260816040000_AddAoTrangBorrowReturnFields")]
    public partial class AddAoTrangBorrowReturnFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AoTrangStatus",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "BorrowAoTrangTime",
                table: "RetreatRegistrations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReturnAoTrangTime",
                table: "RetreatRegistrations",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AoTrangStatus",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "BorrowAoTrangTime",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "ReturnAoTrangTime",
                table: "RetreatRegistrations");
        }
    }
}
