using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public EventsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Publicly view events
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Event>>> GetEvents([FromQuery] string? search)
        {
            var query = _context.Events.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(e => e.Title.ToLower().Contains(s) || e.Location.ToLower().Contains(s));
            }

            return await query.OrderByDescending(e => e.Date).ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Event>> GetEvent(Guid id)
        {
            var @event = await _context.Events.FindAsync(id);
            if (@event == null) return NotFound();
            return @event;
        }

        private async Task<bool> HasPermissionAsync(string action)
        {
            if (User.IsInRole("Admin") || User.IsInRole("admin")) return true;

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

        // Restricted to Admin or user with ManageEvents permissions
        [Authorize]
        [HttpPost]
        public async Task<ActionResult<Event>> CreateEvent(EventDto dto)
        {
            if (!await HasPermissionAsync("create"))
            {
                return Forbid();
            }

            var @event = new Event
            {
                Title = dto.Title,
                Date = dto.Date,
                Location = dto.Location,
                Thumbnail = dto.Thumbnail,
                Url = dto.Url,
                InterestedCount = 0,
                AttendingCount = 0
            };

            _context.Events.Add(@event);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetEvent), new { id = @event.Id }, @event);
        }

        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEvent(Guid id, EventDto dto)
        {
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var @event = await _context.Events.FindAsync(id);
            if (@event == null) return NotFound();

            @event.Title = dto.Title;
            @event.Date = dto.Date;
            @event.Location = dto.Location;
            @event.Thumbnail = dto.Thumbnail;
            @event.Url = dto.Url;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEvent(Guid id)
        {
            if (!await HasPermissionAsync("delete"))
            {
                return Forbid();
            }

            var @event = await _context.Events.FindAsync(id);
            if (@event == null) return NotFound();

            _context.Events.Remove(@event);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Public Interaction with anti-spam check
        [HttpPost("{id}/interact")]
        public async Task<IActionResult> Interact(Guid id, [FromBody] InteractionDto dto)
        {
            var @event = await _context.Events.FindAsync(id);
            if (@event == null) return NotFound(new { message = "Không tìm thấy sự kiện." });

            if (dto.InteractionType != "Interested" && dto.InteractionType != "Attending")
            {
                return BadRequest(new { message = "Loại tương tác không hợp lệ." });
            }

            // Get current user ID if logged in
            Guid? userId = null;
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                userId = parsedUserId;
            }

            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var today = DateTime.UtcNow.Date;

            // Check if there is an interaction today for this event, action, and user/IP
            bool alreadyInteracted = false;
            if (userId.HasValue)
            {
                alreadyInteracted = await _context.EventInteractions.AnyAsync(ei =>
                    ei.EventId == id &&
                    ei.UserId == userId.Value &&
                    ei.InteractionType == dto.InteractionType &&
                    ei.Date == today);
            }
            else
            {
                alreadyInteracted = await _context.EventInteractions.AnyAsync(ei =>
                    ei.EventId == id &&
                    ei.IpAddress == ipAddress &&
                    ei.InteractionType == dto.InteractionType &&
                    ei.Date == today);
            }

            if (alreadyInteracted)
            {
                return BadRequest(new { message = "Bạn đã thực hiện hành động này hôm nay rồi." });
            }

            // Save interaction
            var interaction = new EventInteraction
            {
                EventId = id,
                UserId = userId,
                IpAddress = ipAddress,
                InteractionType = dto.InteractionType,
                Date = today
            };
            _context.EventInteractions.Add(interaction);

            // Update event count
            if (dto.InteractionType == "Interested")
            {
                @event.InterestedCount++;
            }
            else if (dto.InteractionType == "Attending")
            {
                @event.AttendingCount++;
            }

            await _context.SaveChangesAsync();
            return Ok(new { 
                interestedCount = @event.InterestedCount, 
                attendingCount = @event.AttendingCount 
            });
        }
    }

    public class EventDto
    {
        public string Title { get; set; } = null!;
        public DateTime Date { get; set; }
        public string Location { get; set; } = null!;
        public string? Thumbnail { get; set; }
        public string? Url { get; set; }
    }

    public class InteractionDto
    {
        public string InteractionType { get; set; } = null!;
    }
}
