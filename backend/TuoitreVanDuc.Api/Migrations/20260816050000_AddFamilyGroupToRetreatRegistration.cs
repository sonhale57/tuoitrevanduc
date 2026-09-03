using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

using TuoitreVanDuc.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace TuoitreVanDuc.Api.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260816050000_AddFamilyGroupToRetreatRegistration")]
    public partial class AddFamilyGroupToRetreatRegistration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "FamilyGroupNumber",
                table: "RetreatRegistrations",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FamilyGroupName",
                table: "RetreatRegistrations",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FamilyGroupNumber",
                table: "RetreatRegistrations");

            migrationBuilder.DropColumn(
                name: "FamilyGroupName",
                table: "RetreatRegistrations");
        }
    }
}
