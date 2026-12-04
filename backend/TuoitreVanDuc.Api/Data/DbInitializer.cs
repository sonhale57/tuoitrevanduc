using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Models;
using TuoitreVanDuc.Api.Helpers;
using System;
using System.Collections.Generic;
using System.Linq;

namespace TuoitreVanDuc.Api.Data
{
    public static class DbInitializer
    {
        public static void Initialize(ApplicationDbContext context)
        {
            try
            {
                context.Database.Migrate();
            }
            catch { }

            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'Email')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] DROP COLUMN [Email];
                    END
                    IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'CheckInNote')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] DROP COLUMN [CheckInNote];
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'AoTrangStatus')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] ADD [AoTrangStatus] nvarchar(max) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'BorrowAoTrangTime')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] ADD [BorrowAoTrangTime] datetime2 NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'FamilyGroupNumber')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] ADD [FamilyGroupNumber] int NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('RetreatRegistrations') AND name = 'FamilyGroupName')
                    BEGIN
                        ALTER TABLE [RetreatRegistrations] ADD [FamilyGroupName] nvarchar(max) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Retreats') AND name = 'RetreatCode')
                    BEGIN
                        ALTER TABLE [Retreats] ADD [RetreatCode] nvarchar(max) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Events') AND name = 'Url')
                    BEGIN
                        ALTER TABLE [Events] ADD [Url] nvarchar(max) NULL;
                    END
                    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('DynamicForms') AND name = 'QuyYDate')
                    BEGIN
                        ALTER TABLE [DynamicForms] ADD [QuyYDate] nvarchar(max) NULL;
                    END
                ");
            }
            catch { }

            try
            {
                context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AuditLogs')
                    BEGIN
                        CREATE TABLE [AuditLogs] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [UserId] uniqueidentifier NULL,
                            [UserName] nvarchar(max) NOT NULL DEFAULT '',
                            [UserFullName] nvarchar(max) NOT NULL DEFAULT '',
                            [Action] nvarchar(max) NOT NULL DEFAULT '',
                            [EntityName] nvarchar(max) NOT NULL DEFAULT '',
                            [EntityId] nvarchar(max) NOT NULL DEFAULT '',
                            [Description] nvarchar(max) NOT NULL DEFAULT '',
                            [OldValue] nvarchar(max) NULL,
                            [NewValue] nvarchar(max) NULL,
                            [IpAddress] nvarchar(max) NULL,
                            [Timestamp] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DynamicForms')
                    BEGIN
                        CREATE TABLE [dbo].[DynamicForms] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [Title] nvarchar(255) NOT NULL DEFAULT '',
                            [Slug] nvarchar(255) NOT NULL DEFAULT '',
                            [Description] nvarchar(max) NULL,
                            [FormCategory] nvarchar(50) NOT NULL DEFAULT 'General',
                            [IsActive] bit NOT NULL DEFAULT 1,
                            [ClosingStrategy] nvarchar(50) NOT NULL DEFAULT 'Manual',
                            [MaxSubmissions] int NULL,
                            [CloseDate] datetime2 NULL,
                            [CurrentSubmissionCount] int NOT NULL DEFAULT 0,
                            [RequireFullName] bit NOT NULL DEFAULT 1,
                            [ShowDharmaName] bit NOT NULL DEFAULT 1,
                            [RequireDharmaName] bit NOT NULL DEFAULT 0,
                            [ShowBirthYear] bit NOT NULL DEFAULT 1,
                            [RequireBirthYear] bit NOT NULL DEFAULT 0,
                            [ShowIdentityCard] bit NOT NULL DEFAULT 1,
                            [RequireIdentityCard] bit NOT NULL DEFAULT 0,
                            [RequirePhoneNumber] bit NOT NULL DEFAULT 1,
                            [ShowGender] bit NOT NULL DEFAULT 1,
                            [RequireGender] bit NOT NULL DEFAULT 0,
                            [ShowAddress] bit NOT NULL DEFAULT 1,
                            [RequireAddress] bit NOT NULL DEFAULT 0,
                            [Custom1_Label] nvarchar(255) NULL,
                            [Custom1_Required] bit NOT NULL DEFAULT 0,
                            [Custom2_Label] nvarchar(255) NULL,
                            [Custom2_Required] bit NOT NULL DEFAULT 0,
                            [Custom3_Label] nvarchar(255) NULL,
                            [Custom3_Required] bit NOT NULL DEFAULT 0,
                            [Custom4_Label] nvarchar(255) NULL,
                            [Custom4_Required] bit NOT NULL DEFAULT 0,
                            [Custom5_Label] nvarchar(255) NULL,
                            [Custom5_Required] bit NOT NULL DEFAULT 0,
                            [Custom6_Label] nvarchar(255) NULL,
                            [Custom6_Required] bit NOT NULL DEFAULT 0,
                            [Custom7_Label] nvarchar(255) NULL,
                            [Custom7_Required] bit NOT NULL DEFAULT 0,
                            [Custom8_Label] nvarchar(255) NULL,
                            [Custom8_Required] bit NOT NULL DEFAULT 0,
                            [Custom9_Label] nvarchar(255) NULL,
                            [Custom9_Required] bit NOT NULL DEFAULT 0,
                            [Custom10_Label] nvarchar(255) NULL,
                            [Custom10_Required] bit NOT NULL DEFAULT 0,
                            [CreatedAt] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DynamicFormSubmissions')
                    BEGIN
                        CREATE TABLE [dbo].[DynamicFormSubmissions] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [FormId] uniqueidentifier NOT NULL,
                            [RegistrationNumber] int NOT NULL DEFAULT 0,
                            [FullName] nvarchar(255) NOT NULL DEFAULT '',
                            [DharmaName] nvarchar(255) NULL,
                            [BirthYear] int NULL,
                            [IdentityCard] nvarchar(50) NULL,
                            [PhoneNumber] nvarchar(20) NOT NULL DEFAULT '',
                            [Gender] nvarchar(10) NULL,
                            [Address] nvarchar(500) NULL,
                            [Custom1_Value] nvarchar(max) NULL,
                            [Custom2_Value] nvarchar(max) NULL,
                            [Custom3_Value] nvarchar(max) NULL,
                            [Custom4_Value] nvarchar(max) NULL,
                            [Custom5_Value] nvarchar(max) NULL,
                            [Custom6_Value] nvarchar(max) NULL,
                            [Custom7_Value] nvarchar(max) NULL,
                            [Custom8_Value] nvarchar(max) NULL,
                            [Custom9_Value] nvarchar(max) NULL,
                            [Custom10_Value] nvarchar(max) NULL,
                            [Status] nvarchar(50) NOT NULL DEFAULT 'Submitted',
                            [SubmittedAt] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('DynamicFormSubmissions') AND name = 'RegistrationNumber')
                        BEGIN
                            ALTER TABLE [DynamicFormSubmissions] ADD [RegistrationNumber] int NOT NULL DEFAULT 0;
                        END

                        EXEC(N'
                            IF EXISTS (SELECT 1 FROM [DynamicFormSubmissions] WHERE [RegistrationNumber] = 0)
                            BEGIN
                                ;WITH Numbered AS (
                                    SELECT [Id], ROW_NUMBER() OVER (PARTITION BY [FormId] ORDER BY [SubmittedAt] ASC, [Id] ASC) AS RN
                                    FROM [DynamicFormSubmissions]
                                )
                                UPDATE s
                                SET s.[RegistrationNumber] = n.RN
                                FROM [DynamicFormSubmissions] s
                                INNER JOIN Numbered n ON s.[Id] = n.[Id]
                                WHERE s.[RegistrationNumber] = 0;
                            END
                        ');
                    END
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CashTransactions')
                    BEGIN
                        CREATE TABLE [CashTransactions] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [TransactionCode] nvarchar(50) NOT NULL,
                            [Type] nvarchar(20) NOT NULL,
                            [Category] nvarchar(100) NOT NULL,
                            [Amount] decimal(18,2) NOT NULL DEFAULT 0,
                            [TransactionDate] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE()),
                            [PaymentMethod] nvarchar(30) NOT NULL DEFAULT 'BankTransfer',
                            [Source] nvarchar(50) NOT NULL DEFAULT 'Manual',
                            [RetreatId] uniqueidentifier NULL,
                            [RetreatRegistrationId] uniqueidentifier NULL,
                            [PayerOrReceiver] nvarchar(255) NOT NULL DEFAULT '',
                            [PhoneNumber] nvarchar(50) NULL,
                            [Description] nvarchar(1000) NOT NULL DEFAULT '',
                            [Notes] nvarchar(max) NULL,
                            [AttachmentUrl] nvarchar(max) NULL,
                            [CreatedByUserId] uniqueidentifier NULL,
                            [CreatedByUserName] nvarchar(max) NULL,
                            [CreatedAt] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE()),
                            [UpdatedAt] datetime2 NULL
                        );
                        CREATE INDEX [IX_CashTransactions_TransactionDate] ON [CashTransactions] ([TransactionDate]);
                        CREATE INDEX [IX_CashTransactions_Type] ON [CashTransactions] ([Type]);
                        CREATE INDEX [IX_CashTransactions_RetreatRegistrationId] ON [CashTransactions] ([RetreatRegistrationId]);
                    END
                ");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[DbInitializer Warning] {ex.Message}");
            }

            SeedDefaultUser(context);
        }

        public static void SeedDefaultUser(ApplicationDbContext context)
        {
            // 1. Seed Roles
            var adminRoleId = Guid.Parse("11111111-1111-1111-1111-111111111111");
            var userRoleId = Guid.Parse("22222222-2222-2222-2222-222222222222");

            if (!context.Roles.Any())
            {
                context.Roles.AddRange(
                    new Role { Id = adminRoleId, Name = "Admin" },
                    new Role { Id = userRoleId, Name = "User" }
                );
                context.SaveChanges();
            }

            // 2. Seed Default Permissions (15 Functional Permissions)
            var defaultPermissions = new List<Permission>
            {
                // Nhóm 1: Khóa Tu & Tu Sinh
                new Permission { Name = "ManageRetreats", Description = "Quản lý Khóa tu học", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageCheckIn", Description = "Điểm danh & Check-in", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageGroups", Description = "Phân chia Gia đình", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageAoTrang", Description = "Quản lý Áo tràng", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageMembers", Description = "Hồ sơ Tu sinh", GroupName = "Khóa Tu & Tu Sinh" },

                // Nhóm 2: Tài Chính & Thu Chi
                new Permission { Name = "ManageFinance", Description = "Quản lý Thu Chi & Sổ Quỹ", GroupName = "Tài Chính & Quỹ" },

                // Nhóm 3: Nội Dung & Sự Kiện
                new Permission { Name = "ManageContent", Description = "Quản trị Bài viết & Tin tức", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageCategories", Description = "Danh mục Bài viết", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageEvents", Description = "Quản lý Sự kiện Phật sự", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageMedia", Description = "Thư viện Media & Tải ảnh", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageForms", Description = "Quản lý Form Đăng ký", GroupName = "Nội Dung & Sự Kiện" },

                // Nhóm 4: Hệ Thống & Cài Đặt
                new Permission { Name = "ManageHomepage", Description = "Cấu hình Trang chủ", GroupName = "Hệ Thống & Cài Đặt" },
                new Permission { Name = "ManageSettings", Description = "Cấu hình Hệ thống & Giao diện", GroupName = "Hệ Thống & Cài Đặt" },
                new Permission { Name = "ManageSystem", Description = "Quản trị Users & Phân quyền", GroupName = "Hệ Thống & Cài Đặt" },
                new Permission { Name = "ManageAuditLogs", Description = "Nhật ký Hệ thống", GroupName = "Hệ Thống & Cài Đặt" }
            };

            foreach (var perm in defaultPermissions)
            {
                var existing = context.Permissions.FirstOrDefault(p => p.Name == perm.Name);
                if (existing == null)
                {
                    context.Permissions.Add(perm);
                }
                else
                {
                    existing.Description = perm.Description;
                    existing.GroupName = perm.GroupName;
                }
            }
            context.SaveChanges();

            // 3. Seed Default Admin User
            var adminUser = context.Users.FirstOrDefault(u => u.Username == "admin");
            if (adminUser == null)
            {
                adminUser = new User
                {
                    Username = "admin",
                    PasswordHash = HashHelper.HashPassword("admin123"),
                    FullName = "Ban Quản Trị",
                    Email = "admin@tuoitrevanduc.org",
                    CreatedAt = DateTime.UtcNow,
                    IsActive = true
                };
                context.Users.Add(adminUser);
                context.SaveChanges();

                var adminRole = context.Roles.FirstOrDefault(r => r.Name == "Admin");
                if (adminRole != null)
                {
                    context.UserRoles.Add(new UserRole
                    {
                        UserId = adminUser.Id,
                        RoleId = adminRole.Id
                    });
                    context.SaveChanges();
                }
            }

            // 4. Seed Default General User
            var generalUser = context.Users.FirstOrDefault(u => u.Username == "user");
            if (generalUser == null)
            {
                generalUser = new User
                {
                    Username = "user",
                    PasswordHash = HashHelper.HashPassword("user123"),
                    FullName = "Tu Sinh Mặc Định",
                    Email = "user@tuoitrevanduc.org",
                    CreatedAt = DateTime.UtcNow,
                    IsActive = true
                };
                context.Users.Add(generalUser);
                context.SaveChanges();

                var userRole = context.Roles.FirstOrDefault(r => r.Name == "User");
                if (userRole != null)
                {
                    context.UserRoles.Add(new UserRole
                    {
                        UserId = generalUser.Id,
                        RoleId = userRole.Id
                    });
                    context.SaveChanges();
                }
            }

            // 5. Assign All Permissions to Admin
            var allPermissions = context.Permissions.ToList();
            foreach (var perm in allPermissions)
            {
                var existing = context.UserPermissions.FirstOrDefault(up => up.UserId == adminUser.Id && up.PermissionId == perm.Id);
                if (existing == null)
                {
                    context.UserPermissions.Add(new UserPermission
                    {
                        UserId = adminUser.Id,
                        PermissionId = perm.Id,
                        CanCreate = true,
                        CanRead = true,
                        CanUpdate = true,
                        CanDelete = true
                    });
                }
                else
                {
                    existing.CanCreate = true;
                    existing.CanRead = true;
                    existing.CanUpdate = true;
                    existing.CanDelete = true;
                }
            }
            context.SaveChanges();
        }
    }
}
