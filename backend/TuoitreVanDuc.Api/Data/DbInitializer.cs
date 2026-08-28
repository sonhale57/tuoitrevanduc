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

            // 2. Seed Default Permissions (14 Functional Permissions)
            var defaultPermissions = new List<Permission>
            {
                // Nhóm 1: Khóa Tu & Tu Sinh
                new Permission { Name = "ManageRetreats", Description = "Quản lý Khóa tu học", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageCheckIn", Description = "Điểm danh & Check-in", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageGroups", Description = "Phân chia Gia đình", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageAoTrang", Description = "Quản lý Áo tràng", GroupName = "Khóa Tu & Tu Sinh" },
                new Permission { Name = "ManageMembers", Description = "Hồ sơ Tu sinh", GroupName = "Khóa Tu & Tu Sinh" },

                // Nhóm 2: Nội Dung & Sự Kiện
                new Permission { Name = "ManageContent", Description = "Quản trị Bài viết & Tin tức", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageCategories", Description = "Danh mục Bài viết", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageEvents", Description = "Quản lý Sự kiện Phật sự", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageMedia", Description = "Thư viện Media & Tải ảnh", GroupName = "Nội Dung & Sự Kiện" },
                new Permission { Name = "ManageForms", Description = "Quản lý Form Đăng ký", GroupName = "Nội Dung & Sự Kiện" },

                // Nhóm 3: Hệ Thống & Cài Đặt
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

            // 6. Seed Test Contents with thumbnails for categories
            var existingCategories = context.Categories.ToList();
            if (!existingCategories.Any())
            {
                var defaultCategories = new List<Category>
                {
                    new Category { Name = "Lịch tu học", Slug = "lich-tu-hoc", Description = "Các khóa tu học và hoạt động Phật sự của Tuổi Trẻ Vạn Đức.", DisplayOrder = 0 },
                    new Category { Name = "Tin tức & Sự kiện", Slug = "tin-tuc-su-kien", Description = "Tin tức Phật sự nổi bật và các sự kiện sắp diễn ra.", DisplayOrder = 1 },
                    new Category { Name = "Chia sẻ & Cảm nhận", Slug = "chia-se-cam-nhan", Description = "Những dòng cảm xúc, bài học trải nghiệm từ cuộc sống và tu tập.", DisplayOrder = 2 },
                    new Category { Name = "Phật pháp ứng dụng", Slug = "phat-phap-ung-dung", Description = "Ứng dụng lời Phật dạy vào đời sống thường nhật của giới trẻ.", DisplayOrder = 3 }
                };
                context.Categories.AddRange(defaultCategories);
                context.SaveChanges();
                existingCategories = context.Categories.ToList();
            }

            var samplePostTemplates = new[]
            {
                new { 
                    Title = "Khóa Tu Mùa Hè - Nuôi Dưỡng Tâm Hồn Trẻ", 
                    Sapo = "Khóa tu mùa hè năm nay hứa hẹn mang lại những bài học quý giá về lòng hiếu kính và kỹ năng sống chánh niệm.", 
                    Body = "<p>Khóa tu mùa hè tại Chùa Vạn Đức thu hút hàng ngàn khóa sinh tham gia. Tại đây, các bạn trẻ được học cách tĩnh tâm, lắng nghe bản thân và trân trọng tình cảm gia đình. Qua các bài giảng của quý Thầy, các em hiểu rõ hơn về luật nhân quả, cách ứng xử văn minh và xây dựng lối sống lành mạnh.</p>",
                    ImageUrl = "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800&auto=format&fit=crop&q=60"
                },
                new { 
                    Title = "Thiền Tập Mỗi Ngày - Chìa Khóa Giảm Căng Thẳng Cho Giới Trẻ", 
                    Sapo = "Chỉ với 10 phút thiền định mỗi ngày, bạn sẽ tìm thấy sự bình yên và tập trung cao độ giữa cuộc sống bận rộn.", 
                    Body = "<p>Thiền tập không còn là điều gì quá xa vời hay chỉ dành cho người lớn tuổi. Khoa học đã chứng minh thiền giúp cải thiện sự tập trung, giải tỏa stress và tái tạo năng lượng cực kỳ hiệu quả. Hãy bắt đầu từ tư thế ngồi thoải mái, nhắm mắt và tập trung quan sát hơi thở vào ra tự nhiên.</p>",
                    ImageUrl = "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&auto=format&fit=crop&q=60"
                },
                new { 
                    Title = "Đại Lễ Vu Lan Báo Hiếu - Ý Nghĩa Hoa Hồng Cài Áo", 
                    Sapo = "Mỗi mùa Vu Lan về, những chiếc hoa hồng cài áo lại nhắc nhở chúng ta về ân đức sinh thành dưỡng dục thiêng liêng.", 
                    Body = "<p>Vu Lan là dịp để mỗi người con hướng về cha mẹ. Bông hồng đỏ thắm dành cho những ai còn cả cha lẫn mẹ, bông hồng nhạt cho người mất cha hoặc mẹ, và bông hồng trắng buồn thương cho người đã mất cả hai. Dù là màu hoa nào, lòng hiếu thảo vẫn luôn cần được thể hiện bằng hành động thiết thực mỗi ngày.</p>",
                    ImageUrl = "https://images.unsplash.com/photo-1609137144813-2fa6474fb24e?w=800&auto=format&fit=crop&q=60"
                },
                new { 
                    Title = "Ứng Dụng Lời Phật Dạy Để Vượt Qua Thất Bại Trong Học Tập", 
                    Sapo = "Thất bại không phải là dấu chấm hết mà là cơ hội để học hỏi và rèn luyện tâm kiên nhẫn theo tinh thần Phật giáo.", 
                    Body = "<p>Khi đối mặt với điểm số không tốt hoặc thi trượt, người trẻ dễ rơi vào trạng thái chán nản. Phật giáo dạy về tính Vô thường - mọi trạng thái cảm xúc hay hoàn cảnh đều thay đổi. Nhận thức được điều này giúp bạn không bám chấp vào nỗi buồn, giữ tâm bình thản để phân tích nguyên nhân và nỗ lực hơn.</p>",
                    ImageUrl = "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?w=800&auto=format&fit=crop&q=60"
                },
                new { 
                    Title = "Ăn Chay Và Sức Khỏe Lành Mạnh Cho Thế Hệ Gen Z", 
                    Sapo = "Ăn chay ngày nay không chỉ vì lý do tôn giáo mà đã trở thành xu hướng sống xanh, bảo vệ môi trường và sức khỏe.", 
                    Body = "<p>Chế độ ăn nhiều rau xanh, củ quả giúp thanh lọc cơ thể, giảm nguy cơ mắc các bệnh tim mạch. Đồng thời, việc ăn chay cũng nuôi dưỡng lòng từ bi đối với chúng sanh. Rất nhiều bạn trẻ Gen Z đã lựa chọn ăn chay định kỳ hoặc thuần chay để sống an lành và bảo vệ trái đất.</p>",
                    ImageUrl = "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=800&auto=format&fit=crop&q=60"
                }
            };

            foreach (var cat in existingCategories)
            {
                // Seed if this category has no published posts
                if (!context.Contents.Any(c => c.CategoryId == cat.Id && c.Type == "Post"))
                {
                    int index = 0;
                    foreach (var template in samplePostTemplates)
                    {
                        context.Contents.Add(new Content
                        {
                            Title = $"[{cat.Name}] {template.Title}",
                            Slug = $"{cat.Slug}-{(index + 1)}-{Guid.NewGuid().ToString().Substring(0, 5)}",
                            Sapo = template.Sapo,
                            Body = template.Body,
                            Type = "Post",
                            CategoryId = cat.Id,
                            AuthorId = adminUser.Id,
                            AuthorName = "Hạnh Đăng",
                            Source = "Tuổi Trẻ Vạn Đức",
                            Status = "Published",
                            ImageUrl = template.ImageUrl,
                            CreatedAt = DateTime.UtcNow.AddHours(-index * 4)
                        });
                        index++;
                    }
                }
            }
            context.SaveChanges();

            // Update existing posts that have no thumbnail
            var postsWithoutImage = context.Contents.Where(c => c.Type == "Post" && string.IsNullOrEmpty(c.ImageUrl)).ToList();
            if (postsWithoutImage.Any())
            {
                int imgIdx = 0;
                foreach (var post in postsWithoutImage)
                {
                    post.ImageUrl = samplePostTemplates[imgIdx % samplePostTemplates.Length].ImageUrl;
                    imgIdx++;
                }
                context.SaveChanges();
            }

            // 7. Seed Past/Completed Retreats and their Registrations
            if (!context.Retreats.Any(r => r.Title.Contains("Hương Sen Mùa Hè 2025")))
            {
                var pastRetreat1 = new Retreat
                {
                    Title = "Khóa Tu Học Hương Sen Mùa Hè 2025",
                    Location = "Chùa Vạn Đức",
                    Cost = 0,
                    StartDate = DateTime.UtcNow.AddMonths(-12),
                    EndDate = DateTime.UtcNow.AddMonths(-12).AddDays(5),
                    DepartureTime = "05:30",
                    PickupPoints = "Chùa Vạn Đức | Trạm Ngã tư Thủ Đức",
                    Quantity = 80,
                    RegisteredCount = 20,
                    IsActive = false,
                    CreatedAt = DateTime.UtcNow.AddMonths(-12).AddDays(-10)
                };

                var pastRetreat2 = new Retreat
                {
                    Title = "Khóa Tu Học Tĩnh Lặng Đông 2025",
                    Location = "Đại Tòng Lâm, Bà Rịa Vũng Tàu",
                    Cost = 200000,
                    StartDate = DateTime.UtcNow.AddMonths(-6),
                    EndDate = DateTime.UtcNow.AddMonths(-6).AddDays(3),
                    DepartureTime = "06:00",
                    PickupPoints = "Chùa Vạn Đức | Hàng Xanh",
                    Quantity = 60,
                    RegisteredCount = 20,
                    IsActive = false,
                    CreatedAt = DateTime.UtcNow.AddMonths(-6).AddDays(-10)
                };

                var activeRetreat = new Retreat
                {
                    Title = "Khóa Tu Học An Lạc Hiện Tại 2026",
                    Location = "Chùa Vạn Đức",
                    Cost = 0,
                    StartDate = DateTime.UtcNow.AddDays(15),
                    EndDate = DateTime.UtcNow.AddDays(20),
                    DepartureTime = "05:00",
                    PickupPoints = "Chùa Vạn Đức | Trạm Ngã tư Thủ Đức | Hàng Xanh",
                    Quantity = 100,
                    RegisteredCount = 20,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-5)
                };

                var paidActiveRetreat = new Retreat
                {
                    Title = "Khóa Tu Trải Nghiệm Có Phí 2026",
                    Location = "Thiền Viện Trúc Lâm",
                    Cost = 500000,
                    StartDate = DateTime.UtcNow.AddDays(30),
                    EndDate = DateTime.UtcNow.AddDays(35),
                    DepartureTime = "06:00",
                    PickupPoints = "Chùa Vạn Đức",
                    Quantity = 50,
                    RegisteredCount = 20,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                };

                context.Retreats.AddRange(pastRetreat1, pastRetreat2, activeRetreat, paidActiveRetreat);
                context.SaveChanges();

                // Create a pool of 35 distinct members
                var membersList = new List<Member>();
                for (int m = 1; m <= 35; m++)
                {
                    var cccd = $"2222333344{m:D2}";
                    var existingMember = context.Members.FirstOrDefault(mb => mb.IdentityCard == cccd);
                    if (existingMember == null)
                    {
                        existingMember = new Member
                        {
                            FullName = $"Phật Tử Diệu Âm {m}",
                            DharmaName = $"Diệu Âm {m}",
                            PhoneNumber = $"09090000{m:D2}",
                            EmergencyPhone = "0909111111",
                            IdentityCard = cccd,
                            Gender = m % 2 == 0 ? "Nữ" : "Nam",
                            BirthYear = 1990 + (m % 15),
                            CreatedAt = DateTime.UtcNow.AddMonths(-13)
                        };
                        context.Members.Add(existingMember);
                    }
                    membersList.Add(existingMember);
                }
                context.SaveChanges();
            }

            // 8. Register 20 members for EVERY retreat with a shift of 5 members to create 15 repeating participants
            var allRetreats = context.Retreats.ToList();
            var allMembersPool = context.Members.ToList();
            if (allMembersPool.Count >= 20)
            {
                int retreatIdx = 0;
                foreach (var retreat in allRetreats)
                {
                    // Clear any registrations for this retreat first to ensure a clean seed
                    var existingRegs = context.RetreatRegistrations.Where(rr => rr.RetreatId == retreat.Id).ToList();
                    if (existingRegs.Any())
                    {
                        context.RetreatRegistrations.RemoveRange(existingRegs);
                    }

                    // Register 20 members using a sliding window
                    int startIndex = (retreatIdx * 5) % allMembersPool.Count;
                    for (int i = 0; i < 20; i++)
                    {
                        var member = allMembersPool[(startIndex + i) % allMembersPool.Count];
                        
                        string status = "Approved";
                        if (retreat.StartDate > DateTime.UtcNow)
                        {
                            if (retreat.Cost > 0)
                            {
                                if (i % 5 == 0) status = "Registered";
                                else if (i % 5 == 1) status = "PaidRegistered";
                                else if (i % 5 == 2) status = "ConfirmedAttending";
                                else if (i % 5 == 3) status = "ConfirmedNotAttendingNotRefunded";
                                else status = "ConfirmedNotAttendingRefunded";
                            }
                            else
                            {
                                if (i % 4 == 0) status = "PendingConfirmation";
                                else if (i % 4 == 1) status = "ConfirmedAttending";
                                else if (i % 4 == 2) status = "ConfirmedNotAttending";
                                else status = "Registered";
                            }
                        }

                        context.RetreatRegistrations.Add(new RetreatRegistration
                        {
                            RetreatId = retreat.Id,
                            MemberId = member.Id,
                            BorrowAoTrang = i % 3 == 0,
                            RegistrationNumber = i + 1,
                            PickupPoint = "Chùa Vạn Đức",
                            Status = status,
                            CheckInStatus = "CheckedIn",
                            CheckInTime = DateTimeHelper.VietnamNow,
                            Notes = "Đăng ký mẫu tự động",
                            RegistrationTime = retreat.StartDate.AddDays(-5).AddHours(i)
                        });
                    }

                    retreat.RegisteredCount = 20;
                    retreatIdx++;
                }
                context.SaveChanges();
            }
        }
    }
}
