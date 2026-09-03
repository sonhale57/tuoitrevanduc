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
    public class ContentCommentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ContentCommentsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("{contentId}")]
        public async Task<IActionResult> GetCommentsByContent(Guid contentId)
        {
            var comments = await _context.ContentComments
                .Include(c => c.User)
                .Where(c => c.ContentId == contentId)
                .OrderBy(c => c.CreatedAt)
                .Select(c => new
                {
                    c.Id,
                    c.ContentId,
                    c.UserId,
                    c.Text,
                    c.ParentCommentId,
                    c.CreatedAt,
                    User = new { c.User!.Id, c.User.FullName, c.User.AvatarUrl }
                })
                .ToListAsync();

            return Ok(comments);
        }

        [Authorize]
        [HttpPost]
        public async Task<IActionResult> CreateComment([FromBody] CreateCommentDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
            {
                return Unauthorized();
            }

            var comment = new ContentComment
            {
                ContentId = dto.ContentId,
                UserId = userId,
                Text = dto.Text,
                ParentCommentId = dto.ParentCommentId
            };

            _context.ContentComments.Add(comment);
            await _context.SaveChangesAsync();

            var createdComment = await _context.ContentComments
                .Include(c => c.User)
                .Where(c => c.Id == comment.Id)
                .Select(c => new
                {
                    c.Id,
                    c.ContentId,
                    c.UserId,
                    c.Text,
                    c.ParentCommentId,
                    c.CreatedAt,
                    User = new { c.User!.Id, c.User.FullName, c.User.AvatarUrl }
                })
                .FirstOrDefaultAsync();

            return Ok(createdComment);
        }

        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteComment(Guid id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
            {
                return Unauthorized();
            }

            var comment = await _context.ContentComments.FindAsync(id);
            if (comment == null)
                return NotFound();

            // Only admin or the author can delete
            var isAdmin = User.IsInRole("Admin");
            if (comment.UserId != userId && !isAdmin)
            {
                return Forbid();
            }

            _context.ContentComments.Remove(comment);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Comment deleted" });
        }
    }

    public class CreateCommentDto
    {
        public Guid ContentId { get; set; }
        public string Text { get; set; } = string.Empty;
        public Guid? ParentCommentId { get; set; }
    }
}
