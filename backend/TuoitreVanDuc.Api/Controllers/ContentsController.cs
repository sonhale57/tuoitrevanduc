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
    public class ContentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ContentsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Publicly view content list
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Content>>> GetContents([FromQuery] string? type, [FromQuery] Guid? categoryId, [FromQuery] int? limit, [FromQuery] int? offset, [FromQuery] string? search)
        {
            var query = _context.Contents.Include(c => c.Author).Include(c => c.Category).AsQueryable();
            
            if (!string.IsNullOrEmpty(type))
            {
                query = query.Where(c => c.Type == type);
            }

            if (categoryId.HasValue)
            {
                query = query.Where(c => c.CategoryId == categoryId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(c => c.Title.ToLower().Contains(s) || 
                                         (c.Sapo != null && c.Sapo.ToLower().Contains(s)) || 
                                         c.Body.ToLower().Contains(s));
            }

            var orderedQuery = query.OrderByDescending(c => c.CreatedAt);

            if (offset.HasValue && offset.Value > 0)
            {
                if (limit.HasValue && limit.Value > 0)
                {
                    var items = await orderedQuery.Take(offset.Value + limit.Value).ToListAsync();
                    return items.Skip(offset.Value).ToList();
                }
                else
                {
                    var items = await orderedQuery.ToListAsync();
                    return items.Skip(offset.Value).ToList();
                }
            }

            if (limit.HasValue && limit.Value > 0)
            {
                return await orderedQuery.Take(limit.Value).ToListAsync();
            }

            return await orderedQuery.ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Content>> GetContent(Guid id)
        {
            var content = await _context.Contents
                .Include(c => c.Author)
                .Include(c => c.Category)
                .FirstOrDefaultAsync(c => c.Id == id);
            
            if (content == null) return NotFound();
            return content;
        }

        // GET: api/contents/slug/{slug}
        [HttpGet("slug/{slug}")]
        public async Task<ActionResult<Content>> GetContentBySlug(string slug)
        {
            var content = await _context.Contents
                .Include(c => c.Author)
                .Include(c => c.Category)
                .FirstOrDefaultAsync(c => c.Slug == slug);
            
            if (content == null) return NotFound();
            return content;
        }

        // Allow logged-in users to create Post
        [Authorize]
        [HttpPost]
        public async Task<ActionResult<Content>> CreateContent(ContentDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var isAdmin = User.IsInRole("Admin") || User.IsInRole("admin");
            
            Guid? authorId = null;
            if (Guid.TryParse(userIdString, out var parsedId))
            {
                authorId = parsedId;
            }

            var uniqueSlug = await GenerateUniqueContentSlugAsync(string.IsNullOrEmpty(dto.Slug) ? dto.Title : dto.Slug);

            // Force Type="Post" or "CommunityPost" if not admin
            if (!isAdmin)
            {
                if (dto.Type != "CommunityPost")
                {
                    dto.Type = "CommunityPost";
                }
                dto.Status = "Published"; // Auto publish for community posts
            }

            var content = new Content
            {
                Title = dto.Title,
                Slug = uniqueSlug,
                Body = dto.Body,
                Type = dto.Type,
                ImageUrl = dto.ImageUrl,
                AuthorId = authorId,
                CategoryId = dto.CategoryId,
                Sapo = dto.Sapo,
                AuthorName = dto.AuthorName,
                Source = dto.Source,
                Status = dto.Status ?? "Published",
                MetaTitle = dto.MetaTitle,
                MetaDescription = dto.MetaDescription,
                MetaKeywords = dto.MetaKeywords,
                CreatedAt = DateTime.UtcNow
            };

            _context.Contents.Add(content);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetContent), new { id = content.Id }, content);
        }

        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateContent(Guid id, ContentDto dto)
        {
            var content = await _context.Contents.FindAsync(id);
            if (content == null) return NotFound();

            var isAdmin = User.IsInRole("Admin") || User.IsInRole("admin");
            var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            Guid? currentUserId = Guid.TryParse(userIdString, out var parsedId) ? parsedId : null;

            if (!isAdmin)
            {
                // Non-admin can only edit their own CommunityPost
                if (content.Type != "CommunityPost" || !content.AuthorId.HasValue || content.AuthorId != currentUserId)
                {
                    return Forbid();
                }

                content.Body = dto.Body;
                content.ImageUrl = dto.ImageUrl;
                if (!string.IsNullOrWhiteSpace(dto.Title))
                {
                    content.Title = dto.Title;
                }
            }
            else
            {
                var uniqueSlug = await GenerateUniqueContentSlugAsync(string.IsNullOrEmpty(dto.Slug) ? dto.Title : dto.Slug, id);

                content.Title = dto.Title;
                content.Slug = uniqueSlug;
                content.Body = dto.Body;
                content.Type = dto.Type;
                content.ImageUrl = dto.ImageUrl;
                content.CategoryId = dto.CategoryId;
                content.Sapo = dto.Sapo;
                content.AuthorName = dto.AuthorName;
                content.Source = dto.Source;
                content.Status = dto.Status ?? "Published";
                content.MetaTitle = dto.MetaTitle;
                content.MetaDescription = dto.MetaDescription;
                content.MetaKeywords = dto.MetaKeywords;
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        private async Task<string> GenerateUniqueContentSlugAsync(string phrase, Guid? excludeId = null)
        {
            var baseSlug = Helpers.SlugHelper.GenerateSlug(phrase);
            if (string.IsNullOrEmpty(baseSlug)) baseSlug = "bai-viet";
            
            var slug = baseSlug;
            int counter = 1;
            while (await _context.Contents.AnyAsync(c => c.Slug == slug && (excludeId == null || c.Id != excludeId.Value)))
            {
                slug = $"{baseSlug}-{counter}";
                counter++;
            }
            return slug;
        }

        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteContent(Guid id)
        {
            var content = await _context.Contents.FindAsync(id);
            if (content == null) return NotFound();

            var isAdmin = User.IsInRole("Admin") || User.IsInRole("admin");
            var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            Guid? currentUserId = Guid.TryParse(userIdString, out var parsedId) ? parsedId : null;

            if (!isAdmin)
            {
                // Non-admin can only delete their own CommunityPost
                if (content.Type != "CommunityPost" || !content.AuthorId.HasValue || content.AuthorId != currentUserId)
                {
                    return Forbid();
                }
            }

            // Clean up related comments and reactions if any
            try
            {
                var comments = _context.ContentComments.Where(c => c.ContentId == id);
                _context.ContentComments.RemoveRange(comments);

                var reactions = _context.ContentReactions.Where(r => r.ContentId == id);
                _context.ContentReactions.RemoveRange(reactions);
            }
            catch { }

            _context.Contents.Remove(content);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class ContentDto
    {
        public string Title { get; set; } = null!;
        public string? Slug { get; set; }
        public string Body { get; set; } = null!;
        public string Type { get; set; } = null!; // Post, Comment, Gallery, Banner
        public string? ImageUrl { get; set; }
        public Guid? CategoryId { get; set; }
        public string? Sapo { get; set; }
        public string? AuthorName { get; set; }
        public string? Source { get; set; }
        public string? Status { get; set; }
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public string? MetaKeywords { get; set; }
    }
}
