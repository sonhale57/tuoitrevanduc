using System;
using System.Linq;
using System.Threading.Tasks;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ContentReactionsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ContentReactionsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("{contentId}")]
        public async Task<IActionResult> GetReactionsByContent(Guid contentId)
        {
            var reactions = await _context.ContentReactions
                .Where(r => r.ContentId == contentId)
                .GroupBy(r => r.Type)
                .Select(g => new { Type = g.Key, Count = g.Count() })
                .ToListAsync();

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userReactions = new System.Collections.Generic.List<string>();
            if (!string.IsNullOrEmpty(userIdString) && Guid.TryParse(userIdString, out Guid userId))
            {
                userReactions = await _context.ContentReactions
                    .Where(r => r.ContentId == contentId && r.UserId == userId)
                    .Select(r => r.Type)
                    .ToListAsync();
            }

            return Ok(new
            {
                Summary = reactions,
                UserReactions = userReactions
            });
        }

        [Authorize]
        [HttpPost("toggle")]
        public async Task<IActionResult> ToggleReaction([FromBody] ToggleReactionDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
            {
                return Unauthorized();
            }

            var existingReaction = await _context.ContentReactions
                .FirstOrDefaultAsync(r => r.ContentId == dto.ContentId && r.UserId == userId && r.Type == dto.Type);

            if (existingReaction != null)
            {
                // Remove reaction if it exists
                _context.ContentReactions.Remove(existingReaction);
                await _context.SaveChangesAsync();
                return Ok(new { toggledOn = false });
            }
            else
            {
                // Add reaction if it doesn't exist
                var newReaction = new ContentReaction
                {
                    ContentId = dto.ContentId,
                    UserId = userId,
                    Type = dto.Type
                };
                _context.ContentReactions.Add(newReaction);
                await _context.SaveChangesAsync();
                return Ok(new { toggledOn = true });
            }
        }
    }

    public class ToggleReactionDto
    {
        public Guid ContentId { get; set; }
        public string Type { get; set; } = "Like";
    }
}
