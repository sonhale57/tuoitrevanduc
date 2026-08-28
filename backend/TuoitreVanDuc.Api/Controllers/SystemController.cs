using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [Authorize(Roles = "Admin,admin")]
    [ApiController]
    [Route("api/[controller]")]
    public class SystemController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public SystemController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("users")]
        public async Task<ActionResult<IEnumerable<object>>> GetUsers()
        {
            return await _context.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .Include(u => u.UserPermissions)
                .ThenInclude(up => up.Permission)
                .Select(u => new
                {
                    u.Id,
                    u.Username,
                    u.FullName,
                    u.Email,
                    u.CreatedAt,
                    u.IsActive,
                    Roles = u.UserRoles.Select(ur => ur.Role.Name).ToList(),
                    Permissions = u.UserPermissions.Select(up => new
                    {
                        PermissionName = up.Permission.Name,
                        up.CanCreate,
                        up.CanRead,
                        up.CanUpdate,
                        up.CanDelete
                    }).ToList()
                })
                .ToListAsync();
        }

        [HttpGet("roles")]
        public async Task<ActionResult<IEnumerable<Role>>> GetRoles()
        {
            return await _context.Roles.ToListAsync();
        }

        [HttpPost("users/{userId}/roles")]
        public async Task<IActionResult> UpdateUserRoles(Guid userId, [FromBody] List<string> roleNames)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null) return NotFound(new { message = "User not found." });

            // Remove existing roles
            _context.UserRoles.RemoveRange(user.UserRoles);
            await _context.SaveChangesAsync();

            // Add new roles
            foreach (var roleName in roleNames)
            {
                var role = await _context.Roles.FirstOrDefaultAsync(r => r.Name.ToLower() == roleName.ToLower());
                if (role != null)
                {
                    _context.UserRoles.Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = role.Id
                    });
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "User roles updated successfully." });
        }

        [HttpGet("permissions")]
        public async Task<ActionResult<IEnumerable<Permission>>> GetPermissions()
        {
            var standardPermissions = new List<Permission>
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

            bool changed = false;
            foreach (var sp in standardPermissions)
            {
                var existing = await _context.Permissions.FirstOrDefaultAsync(p => p.Name == sp.Name);
                if (existing == null)
                {
                    _context.Permissions.Add(sp);
                    changed = true;
                }
                else
                {
                    if (existing.Description != sp.Description || existing.GroupName != sp.GroupName)
                    {
                        existing.Description = sp.Description;
                        existing.GroupName = sp.GroupName;
                        changed = true;
                    }
                }
            }

            if (changed)
            {
                await _context.SaveChangesAsync();
            }

            return await _context.Permissions.ToListAsync();
        }

        [HttpGet("users/{userId}/permissions")]
        public async Task<IActionResult> GetUserPermissions(Guid userId)
        {
            var user = await _context.Users
                .Include(u => u.UserPermissions)
                .ThenInclude(up => up.Permission)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null) return NotFound(new { message = "User not found." });

            return Ok(user.UserPermissions.Select(up => new
            {
                PermissionName = up.Permission.Name,
                up.CanCreate,
                up.CanRead,
                up.CanUpdate,
                up.CanDelete
            }).ToList());
        }

        [HttpPost("users/{userId}/permissions")]
        public async Task<IActionResult> UpdateUserPermissions(Guid userId, [FromBody] List<UserPermissionUpdateDto> permissionDtos)
        {
            var user = await _context.Users
                .Include(u => u.UserPermissions)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null) return NotFound(new { message = "User not found." });

            // Remove existing permissions
            _context.UserPermissions.RemoveRange(user.UserPermissions);
            await _context.SaveChangesAsync();

            // Add new permissions
            foreach (var dto in permissionDtos)
            {
                var perm = await _context.Permissions.FirstOrDefaultAsync(p => p.Name == dto.PermissionName);
                if (perm != null)
                {
                    _context.UserPermissions.Add(new UserPermission
                    {
                        UserId = user.Id,
                        PermissionId = perm.Id,
                        CanCreate = dto.CanCreate,
                        CanRead = dto.CanRead,
                        CanUpdate = dto.CanUpdate,
                        CanDelete = dto.CanDelete
                    });
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "User permissions updated successfully." });
        }

        // CRUD Users Endpoints
        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
        {
            if (await _context.Users.AnyAsync(u => u.Username == dto.Username))
            {
                return BadRequest(new { message = "Username already exists." });
            }

            var user = new User
            {
                Username = dto.Username,
                PasswordHash = Helpers.HashHelper.HashPassword(dto.Password),
                FullName = dto.FullName,
                Email = dto.Email,
                CreatedAt = DateTime.UtcNow,
                IsActive = dto.IsActive
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // Assign baseline roles (default is User, if Admin is in Roles assign it)
            var roleNames = dto.Roles.Count > 0 ? dto.Roles : new List<string> { "User" };
            foreach (var roleName in roleNames)
            {
                var role = await _context.Roles.FirstOrDefaultAsync(r => r.Name.ToLower() == roleName.ToLower());
                if (role != null)
                {
                    _context.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id });
                }
            }

            // Assign default permissions
            var permissionsList = dto.Permissions.Count > 0 ? dto.Permissions : new List<UserPermissionUpdateDto>();
            foreach (var permDto in permissionsList)
            {
                var perm = await _context.Permissions.FirstOrDefaultAsync(p => p.Name == permDto.PermissionName);
                if (perm != null)
                {
                    _context.UserPermissions.Add(new UserPermission
                    {
                        UserId = user.Id,
                        PermissionId = perm.Id,
                        CanCreate = permDto.CanCreate,
                        CanRead = permDto.CanRead,
                        CanUpdate = permDto.CanUpdate,
                        CanDelete = permDto.CanDelete
                    });
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "User created successfully." });
        }

        [HttpPut("users/{userId}")]
        public async Task<IActionResult> UpdateUser(Guid userId, [FromBody] UpdateUserDto dto)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return NotFound(new { message = "User not found." });

            var currentUserIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (dto.IsActive.HasValue && !dto.IsActive.Value && userId.ToString() == currentUserIdString)
            {
                return BadRequest(new { message = "Bạn không thể tự khóa tài khoản của chính mình." });
            }

            user.FullName = dto.FullName;
            user.Email = dto.Email;

            if (dto.IsActive.HasValue)
            {
                user.IsActive = dto.IsActive.Value;
            }

            if (!string.IsNullOrEmpty(dto.Password))
            {
                user.PasswordHash = Helpers.HashHelper.HashPassword(dto.Password);
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "User updated successfully." });
        }

        [HttpDelete("users/{userId}")]
        public async Task<IActionResult> DeleteUser(Guid userId)
        {
            var currentUserIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (userId.ToString() == currentUserIdString)
            {
                return BadRequest(new { message = "You cannot delete your own account." });
            }

            var user = await _context.Users
                .Include(u => u.UserRoles)
                .Include(u => u.UserPermissions)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null) return NotFound(new { message = "User not found." });

            _context.UserRoles.RemoveRange(user.UserRoles);
            _context.UserPermissions.RemoveRange(user.UserPermissions);
            _context.Users.Remove(user);

            await _context.SaveChangesAsync();
            return Ok(new { message = "User deleted successfully." });
        }
    }

    public class UserPermissionUpdateDto
    {
        public string PermissionName { get; set; } = null!;
        public bool CanCreate { get; set; }
        public bool CanRead { get; set; }
        public bool CanUpdate { get; set; }
        public bool CanDelete { get; set; }
    }

    public class CreateUserDto
    {
        public string Username { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public bool IsActive { get; set; } = true;
        public List<string> Roles { get; set; } = new();
        public List<UserPermissionUpdateDto> Permissions { get; set; } = new();
    }

    public class UpdateUserDto
    {
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? Password { get; set; }
        public bool? IsActive { get; set; }
    }
}
