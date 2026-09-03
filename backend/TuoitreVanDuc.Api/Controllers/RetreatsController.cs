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
    public class RetreatsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public RetreatsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Publicly view all retreats
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Retreat>>> GetRetreats()
        {
            var retreats = await _context.Retreats.OrderByDescending(r => r.StartDate).ToListAsync();

            if (retreats.Any())
            {
                var counts = await _context.RetreatRegistrations
                    .Where(rr => rr.Status != "Cancelled")
                    .GroupBy(rr => rr.RetreatId)
                    .Select(g => new { RetreatId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.RetreatId, x => x.Count);

                bool needsSave = false;
                foreach (var r in retreats)
                {
                    var actualCount = counts.TryGetValue(r.Id, out var count) ? count : 0;
                    if (r.RegisteredCount != actualCount)
                    {
                        r.RegisteredCount = actualCount;
                        needsSave = true;
                    }
                }

                if (needsSave)
                {
                    await _context.SaveChangesAsync();
                }
            }

            return retreats;
        }

        // Publicly view single retreat
        [HttpGet("{id}")]
        public async Task<ActionResult<Retreat>> GetRetreat(Guid id)
        {
            var retreat = await _context.Retreats.FindAsync(id);
            if (retreat == null) return NotFound();

            var actualCount = await _context.RetreatRegistrations
                .CountAsync(rr => rr.RetreatId == id && rr.Status != "Cancelled");

            if (retreat.RegisteredCount != actualCount)
            {
                retreat.RegisteredCount = actualCount;
                await _context.SaveChangesAsync();
            }

            return retreat;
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
                .Where(up => up.UserId == userId && (up.Permission.Name == "ManageRetreats" || up.Permission.Name == "ManageEvents"));

            return action switch
            {
                "create" => await query.AnyAsync(up => up.CanCreate),
                "read" => await query.AnyAsync(up => up.CanRead),
                "update" => await query.AnyAsync(up => up.CanUpdate),
                "delete" => await query.AnyAsync(up => up.CanDelete),
                _ => false
            };
        }

        // Create retreat - Automatically creates corresponding Event
        [Authorize]
        [HttpPost]
        public async Task<ActionResult<Retreat>> CreateRetreat(RetreatDto dto)
        {
            if (!await HasPermissionAsync("create"))
            {
                return Forbid();
            }

            // 1. Create corresponding event first
            var correspondingEvent = new Event
            {
                Title = dto.Title,
                Date = dto.StartDate,
                Location = dto.Location,
                Thumbnail = dto.PosterUrl,
                InterestedCount = 0,
                AttendingCount = 0
            };
            _context.Events.Add(correspondingEvent);

            // 2. Create the Retreat linking to the Event ID
            var retreat = new Retreat
            {
                Title = dto.Title,
                Location = dto.Location,
                Cost = dto.Cost,
                StartDate = dto.StartDate,
                EndDate = dto.EndDate,
                DepartureTime = dto.DepartureTime,
                PosterUrl = dto.PosterUrl,
                PickupPoints = dto.PickupPoints,
                Quantity = dto.Quantity,
                RegisteredCount = 0,
                EventId = correspondingEvent.Id,
                IsActive = dto.IsActive,
                Notes = dto.Notes,
                RetreatCode = dto.RetreatCode,
                CreatedAt = DateTime.UtcNow
            };
            _context.Retreats.Add(retreat);

            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetRetreat), new { id = retreat.Id }, retreat);
        }

        // Update retreat
        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateRetreat(Guid id, RetreatDto dto)
        {
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var retreat = await _context.Retreats.FindAsync(id);
            if (retreat == null) return NotFound();

            retreat.Title = dto.Title;
            retreat.Location = dto.Location;
            retreat.Cost = dto.Cost;
            retreat.StartDate = dto.StartDate;
            retreat.EndDate = dto.EndDate;
            retreat.DepartureTime = dto.DepartureTime;
            retreat.PosterUrl = dto.PosterUrl;
            retreat.PickupPoints = dto.PickupPoints;
            retreat.Quantity = dto.Quantity;
            retreat.IsActive = dto.IsActive;
            retreat.Notes = dto.Notes;
            retreat.RetreatCode = dto.RetreatCode;

            // Sync with corresponding Event if exists
            if (retreat.EventId.HasValue)
            {
                var correspondingEvent = await _context.Events.FindAsync(retreat.EventId.Value);
                if (correspondingEvent != null)
                {
                    correspondingEvent.Title = dto.Title;
                    correspondingEvent.Date = dto.StartDate;
                    correspondingEvent.Location = dto.Location;
                    correspondingEvent.Thumbnail = dto.PosterUrl;
                }
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Delete retreat
        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteRetreat(Guid id)
        {
            if (!await HasPermissionAsync("delete"))
            {
                return Forbid();
            }

            var retreat = await _context.Retreats.FindAsync(id);
            if (retreat == null) return NotFound();

            // Delete corresponding Event if exists
            if (retreat.EventId.HasValue)
            {
                var correspondingEvent = await _context.Events.FindAsync(retreat.EventId.Value);
                if (correspondingEvent != null)
                {
                    _context.Events.Remove(correspondingEvent);
                }
            }

            _context.Retreats.Remove(retreat);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class RetreatDto
    {
        public string Title { get; set; } = null!;
        public string Location { get; set; } = null!;
        public long Cost { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string DepartureTime { get; set; } = null!;
        public string? PosterUrl { get; set; }
        public string PickupPoints { get; set; } = null!;
        public int Quantity { get; set; }
        public bool IsActive { get; set; }
        public string? Notes { get; set; }
        public string? RetreatCode { get; set; }
    }
}
