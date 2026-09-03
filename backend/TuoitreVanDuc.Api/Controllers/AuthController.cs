using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Helpers;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;

        public AuthController(ApplicationDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto dto)
        {
            if (await _context.Users.AnyAsync(u => u.Username == dto.Username))
            {
                return BadRequest(new { message = "Username already exists." });
            }

            var user = new User
            {
                Username = dto.Username,
                PasswordHash = HashHelper.HashPassword(dto.Password),
                FullName = dto.FullName,
                Email = dto.Email
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // Default to "User" role
            var userRole = await _context.Roles.FirstOrDefaultAsync(r => r.Name == "User");
            if (userRole != null)
            {
                _context.UserRoles.Add(new UserRole
                {
                    UserId = user.Id,
                    RoleId = userRole.Id
                });
                await _context.SaveChangesAsync();
            }

            return Ok(new { message = "Registration successful." });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .Include(u => u.UserPermissions)
                .ThenInclude(up => up.Permission)
                .FirstOrDefaultAsync(u => u.Username == dto.Username);

            if (user == null || !HashHelper.VerifyPassword(dto.Password, user.PasswordHash))
            {
                return Unauthorized(new { message = "Invalid username or password." });
            }

            if (!user.IsActive)
            {
                return BadRequest(new { message = "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ BQT." });
            }

            var roles = user.UserRoles.Select(ur => ur.Role.Name.Equals("admin", StringComparison.OrdinalIgnoreCase) ? "Admin" : ur.Role.Name).ToList();
            var permissions = user.UserPermissions
                .Where(up => up.CanCreate || up.CanRead || up.CanUpdate || up.CanDelete)
                .Select(up => new
                {
                    PermissionName = up.Permission.Name,
                    up.CanCreate,
                    up.CanRead,
                    up.CanUpdate,
                    up.CanDelete
                }).ToList();
            var token = GenerateJwtToken(user, roles);

            return Ok(new
            {
                token,
                user = new
                {
                    user.Id,
                    user.Username,
                    user.FullName,
                user.Email,
                user.AvatarUrl,
                Roles = roles,
                Permissions = permissions
            }
        });
    }

    [Authorize]
    [HttpPut("profile/avatar")]
    public async Task<IActionResult> UpdateAvatar([FromBody] UpdateAvatarDto dto)
    {
        var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
        {
            return Unauthorized();
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound();

        user.AvatarUrl = dto.AvatarUrl;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Cập nhật ảnh đại diện thành công", avatarUrl = user.AvatarUrl });
    }

    [Authorize]
    [HttpPut("profile/name")]
    public async Task<IActionResult> UpdateName([FromBody] UpdateNameDto dto)
    {
        var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            return Unauthorized();

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound();

        user.FullName = dto.FullName;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Cập nhật tên hiển thị thành công", fullName = user.FullName });
    }

    [Authorize]
    [HttpPut("profile/password")]
    public async Task<IActionResult> UpdatePassword([FromBody] UpdatePasswordDto dto)
    {
        var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            return Unauthorized();

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound();

        if (!HashHelper.VerifyPassword(dto.CurrentPassword, user.PasswordHash))
        {
            return BadRequest(new { message = "Mật khẩu hiện tại không đúng." });
        }

        user.PasswordHash = HashHelper.HashPassword(dto.NewPassword);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Cập nhật mật khẩu thành công" });
    }

        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> GetMe()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            {
                return Unauthorized();
            }

            var user = await _context.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .Include(u => u.UserPermissions)
                .ThenInclude(up => up.Permission)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
            {
                return NotFound();
            }

            if (!user.IsActive)
            {
                return Unauthorized(new { message = "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ BQT." });
            }

            var roles = user.UserRoles.Select(ur => ur.Role.Name.Equals("admin", StringComparison.OrdinalIgnoreCase) ? "Admin" : ur.Role.Name).ToList();
            var permissions = user.UserPermissions
                .Where(up => up.CanCreate || up.CanRead || up.CanUpdate || up.CanDelete)
                .Select(up => new
                {
                    PermissionName = up.Permission.Name,
                    up.CanCreate,
                    up.CanRead,
                    up.CanUpdate,
                    up.CanDelete
                }).ToList();

            return Ok(new
            {
                user = new
                {
                    user.Id,
                    user.Username,
                    user.FullName,
                    user.Email,
                    user.AvatarUrl,
                    Roles = roles,
                    Permissions = permissions
                }
            });
        }

        private string GenerateJwtToken(User user, List<string> roles)
        {
            var jwtSection = _configuration.GetSection("Jwt");
            var secretKey = jwtSection["Secret"] ?? "SuperSecretKeyForTuoitreVanDucProject2026SecureKeyMustBeLongEnough";
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, user.Username),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            foreach (var role in roles)
            {
                var roleValue = role.Equals("admin", StringComparison.OrdinalIgnoreCase) ? "Admin" : role;
                claims.Add(new Claim(ClaimTypes.Role, roleValue));
                claims.Add(new Claim("role", roleValue));
            }

            var token = new JwtSecurityToken(
                issuer: jwtSection["Issuer"] ?? "TuoitreVanDucApi",
                audience: jwtSection["Audience"] ?? "TuoitreVanDucFrontend",
                claims: claims,
                expires: DateTime.UtcNow.AddDays(30),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class RegisterDto
    {
        public string Username { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string FullName { get; set; } = null!;
        public string Email { get; set; } = null!;
    }

    public class LoginDto
    {
        public string Username { get; set; } = null!;
        public string Password { get; set; } = null!;
    }

    public class UpdateAvatarDto 
    {
        public string? AvatarUrl { get; set; }
    }

    public class UpdateNameDto 
    {
        public string FullName { get; set; } = null!;
    }

    public class UpdatePasswordDto 
    {
        public string CurrentPassword { get; set; } = null!;
        public string NewPassword { get; set; } = null!;
    }
}
