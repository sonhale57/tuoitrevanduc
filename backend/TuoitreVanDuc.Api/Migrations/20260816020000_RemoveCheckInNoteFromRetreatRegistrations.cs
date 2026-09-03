using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

using TuoitreVanDuc.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace TuoitreVanDuc.Api.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260816020000_RemoveCheckInNoteFromRetreatRegistrations")]
    public partial class RemoveCheckInNoteFromRetreatRegistrations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CheckInNote",
                table: "RetreatRegistrations");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CheckInNote",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: true);
        }
    }
}
