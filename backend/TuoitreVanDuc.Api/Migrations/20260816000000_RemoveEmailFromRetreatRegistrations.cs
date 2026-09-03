using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

using TuoitreVanDuc.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace TuoitreVanDuc.Api.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260816000000_RemoveEmailFromRetreatRegistrations")]
    public partial class RemoveEmailFromRetreatRegistrations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Email",
                table: "RetreatRegistrations");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Email",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }
    }
}
