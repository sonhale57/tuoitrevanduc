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
    [ApiController]
    [Route("api/[controller]")]
    public class RetreatRegistrationsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public RetreatRegistrationsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Public registration for a retreat
        [HttpPost("retreats/{retreatId}/register")]
        public async Task<IActionResult> RegisterForRetreat(Guid retreatId, [FromBody] RegisterRetreatDto dto)
        {
            var retreat = await _context.Retreats.FindAsync(retreatId);
            if (retreat == null) return NotFound(new { message = "Không tìm thấy khóa tu." });

            // Check capacity limit
            var activeRegistrationsCount = await _context.RetreatRegistrations
                .CountAsync(rr => rr.RetreatId == retreatId && rr.Status != "Cancelled");

            if (activeRegistrationsCount >= retreat.Quantity)
            {
                return BadRequest(new { message = "Khóa tu đã đủ số lượng người đăng ký." });
            }

            // Get logged-in user if authenticated
            Guid? userId = null;
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                userId = parsedUserId;
            }

            // Get total count of registrations ever created for this retreat to issue the next sequence number (STT)
            var totalRegistrationsCreated = await _context.RetreatRegistrations
                .CountAsync(rr => rr.RetreatId == retreatId);

            var registration = new RetreatRegistration
            {
                RetreatId = retreatId,
                FullName = dto.FullName,
                DharmaName = dto.DharmaName,
                PhoneNumber = dto.PhoneNumber,
                EmergencyPhone = dto.EmergencyPhone,
                IdentityCard = dto.IdentityCard,
                Gender = dto.Gender,
                BirthYear = dto.BirthYear,
                BorrowAoTrang = dto.BorrowAoTrang,
                ReferralRegistrationId = dto.ReferralRegistrationId,
                RegistrationNumber = totalRegistrationsCreated + 1,
                Email = dto.Email ?? string.Empty,
                PickupPoint = dto.PickupPoint,
                Status = "Registered",
                Notes = dto.Notes,
                UserId = userId,
                RegistrationTime = DateTime.UtcNow
            };

            _context.RetreatRegistrations.Add(registration);

            // Increment registered count
            retreat.RegisteredCount = activeRegistrationsCount + 1;

            await _context.SaveChangesAsync();
            return Ok(registration);
        }

        // Admin view members history (grouped by CCCD / IdentityCard)
        [Authorize]
        [HttpGet("members")]
        public async Task<ActionResult> GetMembers()
        {
            if (!await HasPermissionAsync("read"))
            {
                return Forbid();
            }

            // Group registrations by IdentityCard (CCCD) to get members profile and count their retreats
            var members = await _context.RetreatRegistrations
                .Where(rr => !string.IsNullOrEmpty(rr.IdentityCard))
                .GroupBy(rr => rr.IdentityCard)
                .Select(g => new
                {
                    IdentityCard = g.Key,
                    // Take the latest registration info for the profile details
                    FullName = g.OrderByDescending(r => r.RegistrationTime).First().FullName,
                    DharmaName = g.OrderByDescending(r => r.RegistrationTime).First().DharmaName,
                    PhoneNumber = g.OrderByDescending(r => r.RegistrationTime).First().PhoneNumber,
                    EmergencyPhone = g.OrderByDescending(r => r.RegistrationTime).First().EmergencyPhone,
                    Gender = g.OrderByDescending(r => r.RegistrationTime).First().Gender,
                    BirthYear = g.OrderByDescending(r => r.RegistrationTime).First().BirthYear,
                    // Total retreats registered (all statuses)
                    TotalRegistrations = g.Count(),
                    // Approved/Participated retreats count
                    ParticipatedCount = g.Count(r => r.Status == "Approved")
                })
                .OrderByDescending(m => m.ParticipatedCount)
                .ToListAsync();

            return Ok(members);
        }

        private async Task<bool> HasPermissionAsync(string action)
        {
            if (User.IsInRole("Admin")) return true;

            var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            {
                return false;
            }

            var query = _context.UserPermissions
                .Include(up => up.Permission)
                .Where(up => up.UserId == userId && up.Permission.Name == "ManageEvents");

            return action switch
            {
                "create" => await query.AnyAsync(up => up.CanCreate),
                "read" => await query.AnyAsync(up => up.CanRead),
                "update" => await query.AnyAsync(up => up.CanUpdate),
                "delete" => await query.AnyAsync(up => up.CanDelete),
                _ => false
            };
        }

        // Admin view registrations for a specific retreat
        [Authorize]
        [HttpGet("retreats/{retreatId}/registrations")]
        public async Task<ActionResult<IEnumerable<RetreatRegistration>>> GetRegistrations(Guid retreatId)
        {
            if (!await HasPermissionAsync("read"))
            {
                return Forbid();
            }

            var retreatExists = await _context.Retreats.AnyAsync(r => r.Id == retreatId);
            if (!retreatExists) return NotFound(new { message = "Không tìm thấy khóa tu." });

            return await _context.RetreatRegistrations
                .Where(rr => rr.RetreatId == retreatId)
                .OrderByDescending(rr => rr.RegistrationTime)
                .ToListAsync();
        }

        // Admin update status of registration
        [Authorize]
        [HttpPut("registrations/{id}/status")]
        public async Task<IActionResult> UpdateRegistrationStatus(Guid id, [FromBody] UpdateStatusDto dto)
        {
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            var oldStatus = registration.Status;
            registration.Status = dto.Status;

            // Update Retreat's RegisteredCount if changing Cancelled state
            if (oldStatus != dto.Status)
            {
                var activeRegistrationsCount = await _context.RetreatRegistrations
                    .CountAsync(rr => rr.RetreatId == registration.RetreatId && rr.Status != "Cancelled");
                
                registration.Retreat.RegisteredCount = activeRegistrationsCount;
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Admin delete registration
        [Authorize]
        [HttpDelete("registrations/{id}")]
        public async Task<IActionResult> DeleteRegistration(Guid id)
        {
            if (!await HasPermissionAsync("delete"))
            {
                return Forbid();
            }

            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            _context.RetreatRegistrations.Remove(registration);
            await _context.SaveChangesAsync();

            // Recalculate registered count
            var activeRegistrationsCount = await _context.RetreatRegistrations
                .CountAsync(rr => rr.RetreatId == registration.RetreatId && rr.Status != "Cancelled");
            registration.Retreat.RegisteredCount = activeRegistrationsCount;
            
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class RegisterRetreatDto
    {
        public string FullName { get; set; } = null!;
        public string? DharmaName { get; set; }
        public string PhoneNumber { get; set; } = null!;
        public string? EmergencyPhone { get; set; }
        public string IdentityCard { get; set; } = null!;
        public string Gender { get; set; } = "Nam";
        public int BirthYear { get; set; }
        public bool BorrowAoTrang { get; set; }
        public Guid? ReferralRegistrationId { get; set; }
        public string? Email { get; set; }
        public string PickupPoint { get; set; } = null!;
        public string? Notes { get; set; }
    }

    public class UpdateStatusDto
    {
        public string Status { get; set; } = null!; // Registered, Approved, Cancelled
    }
}
