using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TuoitreVanDuc.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddReturnAoTrangTime : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AuditLogs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    UserName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UserFullName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Action = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    EntityName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    EntityId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    OldValue = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    NewValue = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IpAddress = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Timestamp = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditLogs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DynamicForms",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FormCategory = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RequireFullName = table.Column<bool>(type: "bit", nullable: false),
                    ShowDharmaName = table.Column<bool>(type: "bit", nullable: false),
                    RequireDharmaName = table.Column<bool>(type: "bit", nullable: false),
                    ShowBirthYear = table.Column<bool>(type: "bit", nullable: false),
                    RequireBirthYear = table.Column<bool>(type: "bit", nullable: false),
                    ShowIdentityCard = table.Column<bool>(type: "bit", nullable: false),
                    RequireIdentityCard = table.Column<bool>(type: "bit", nullable: false),
                    RequirePhoneNumber = table.Column<bool>(type: "bit", nullable: false),
                    ShowGender = table.Column<bool>(type: "bit", nullable: false),
                    RequireGender = table.Column<bool>(type: "bit", nullable: false),
                    ShowAddress = table.Column<bool>(type: "bit", nullable: false),
                    RequireAddress = table.Column<bool>(type: "bit", nullable: false),
                    Custom1_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom1_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom2_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom2_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom3_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom3_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom4_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom4_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom5_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom5_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom6_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom6_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom7_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom7_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom8_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom8_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom9_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom9_Required = table.Column<bool>(type: "bit", nullable: false),
                    Custom10_Label = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom10_Required = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DynamicForms", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DynamicFormSubmissions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FormId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FullName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    DharmaName = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    BirthYear = table.Column<int>(type: "int", nullable: true),
                    IdentityCard = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PhoneNumber = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Gender = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Address = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom1_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom2_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom3_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom4_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom5_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom6_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom7_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom8_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom9_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Custom10_Value = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DynamicFormSubmissions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DynamicFormSubmissions_DynamicForms_FormId",
                        column: x => x.FormId,
                        principalTable: "DynamicForms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DynamicFormSubmissions_FormId",
                table: "DynamicFormSubmissions",
                column: "FormId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AuditLogs");

            migrationBuilder.DropTable(
                name: "DynamicFormSubmissions");

            migrationBuilder.DropTable(
                name: "DynamicForms");
        }
    }
}
