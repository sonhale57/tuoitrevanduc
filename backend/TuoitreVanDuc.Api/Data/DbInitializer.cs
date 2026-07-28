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
            context.Database.Migrate();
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

            // 2. Seed Default Permissions
            var defaultPermissions = new List<Permission>
            {
                new Permission { Name = "ManageContent", Description = "Quản lý nội dung (Tin tức, bài viết)", GroupName = "Nội dung" },
                new Permission { Name = "ManageEvents", Description = "Quản lý sự kiện và khóa tu", GroupName = "Sự kiện" },
                new Permission { Name = "ManageAttendance", Description = "Quản lý điểm danh tu sinh", GroupName = "Điểm danh" },
                new Permission { Name = "ManageSystem", Description = "Quản lý hệ thống và phân quyền", GroupName = "Hệ thống" }
            };

            foreach (var perm in defaultPermissions)
            {
                if (!context.Permissions.Any(p => p.Name == perm.Name))
                {
                    context.Permissions.Add(perm);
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

            // 6. Seed Test Contents (10 items) for scroll testing
            if (context.Contents.Count() <= 1)
            {
                var category = context.Categories.FirstOrDefault();
                if (category == null)
                {
                    category = new Category
                    {
                        Name = "Lịch tu học",
                        Slug = "lich-tu-hoc",
                        Description = "Các khóa tu học và hoạt động Phật sự của Tuổi Trẻ Vạn Đức.",
                        DisplayOrder = 0
                    };
                    context.Categories.Add(category);
                    context.SaveChanges();
                }

                for (int i = 1; i <= 10; i++)
                {
                    context.Contents.Add(new Content
                    {
                        Title = $"Bài viết thử nghiệm số {i} - Tìm hiểu Phật pháp nhiệm màu",
                        Slug = $"bai-viet-thu-nghiem-so-{i}",
                        Sapo = $"Đây là sapo dẫn dắt giới thiệu cho bài viết thử nghiệm thứ {i} giúp bạn đọc hiểu nhanh về chủ đề chính.",
                        Body = $"<p>Đây là nội dung chi tiết bài viết thứ {i}. Cư sĩ Phật tử cần giữ giới thanh tịnh, thực hành chánh niệm mỗi ngày.</p>",
                        Type = "Post",
                        CategoryId = category.Id,
                        AuthorId = adminUser.Id,
                        AuthorName = "Hạnh Đăng",
                        Source = "Chùa Vạn Đức",
                        Status = i % 2 == 0 ? "Published" : "Draft",
                        CreatedAt = DateTime.UtcNow.AddMinutes(-i * 10)
                    });
                }
                context.SaveChanges();
            }
        }
    }
}
