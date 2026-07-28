using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class AttendanceController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AttendanceController(ApplicationDbContext context)
        {
            _context = context;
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
                .Where(up => up.UserId == userId && up.Permission.Name == "ManageAttendance");

            return action switch
            {
                "create" => await query.AnyAsync(up => up.CanCreate),
                "read" => await query.AnyAsync(up => up.CanRead),
                "update" => await query.AnyAsync(up => up.CanUpdate),
                "delete" => await query.AnyAsync(up => up.CanDelete),
                _ => false
            };
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Attendance>>> GetAttendances([FromQuery] Guid? eventId)
        {
            if (!await HasPermissionAsync("read"))
            {
                return Forbid();
            }

            var query = _context.Attendances.Include(a => a.Event).AsQueryable();
            if (eventId.HasValue)
            {
                query = query.Where(a => a.EventId == eventId.Value);
            }
            return await query.OrderByDescending(a => a.CheckInTime).ToListAsync();
        }

        [HttpPost]
        public async Task<ActionResult<Attendance>> RecordAttendance(AttendanceDto dto)
        {
            if (!await HasPermissionAsync("create"))
            {
                return Forbid();
            }

            var @event = await _context.Events.FindAsync(dto.EventId);
            if (@event == null)
            {
                return BadRequest(new { message = "Event not found." });
            }

            var attendance = new Attendance
            {
                TuSinhName = dto.TuSinhName,
                EventId = dto.EventId,
                Status = dto.Status,
                Notes = dto.Notes,
                CheckInTime = DateTime.UtcNow
            };

            _context.Attendances.Add(attendance);
            
            // Increment attending count on the event
            if (dto.Status == "Present")
            {
                @event.AttendingCount++;
            }

            await _context.SaveChangesAsync();
            return Ok(attendance);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAttendance(Guid id, AttendanceUpdateDto dto)
        {
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var attendance = await _context.Attendances.Include(a => a.Event).FirstOrDefaultAsync(a => a.Id == id);
            if (attendance == null) return NotFound();

            // Handle changes in status to update AttendingCount on Event
            if (attendance.Status != dto.Status)
            {
                if (attendance.Status == "Present" && dto.Status != "Present")
                {
                    attendance.Event.AttendingCount = Math.Max(0, attendance.Event.AttendingCount - 1);
                }
                else if (attendance.Status != "Present" && dto.Status == "Present")
                {
                    attendance.Event.AttendingCount++;
                }
            }

            attendance.Status = dto.Status;
            attendance.Notes = dto.Notes;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAttendance(Guid id)
        {
            if (!await HasPermissionAsync("delete"))
            {
                return Forbid();
            }

            var attendance = await _context.Attendances.Include(a => a.Event).FirstOrDefaultAsync(a => a.Id == id);
            if (attendance == null) return NotFound();

            if (attendance.Status == "Present")
            {
                attendance.Event.AttendingCount = Math.Max(0, attendance.Event.AttendingCount - 1);
            }

            _context.Attendances.Remove(attendance);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class AttendanceDto
    {
        public string TuSinhName { get; set; } = null!;
        public Guid EventId { get; set; }
        public string Status { get; set; } = "Present"; // Present, Absent, Excused
        public string? Notes { get; set; }
    }

    public class AttendanceUpdateDto
    {
        public string Status { get; set; } = null!;
        public string? Notes { get; set; }
    }
}
