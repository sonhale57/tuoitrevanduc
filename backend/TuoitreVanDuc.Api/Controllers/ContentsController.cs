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
        public async Task<ActionResult<IEnumerable<Content>>> GetContents([FromQuery] string? type, [FromQuery] Guid? categoryId, [FromQuery] int? limit, [FromQuery] int? offset)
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

            var finalQuery = query.OrderByDescending(c => c.CreatedAt).AsQueryable();
            
            if (offset.HasValue && offset.Value > 0)
            {
                finalQuery = finalQuery.Skip(offset.Value);
            }

            if (limit.HasValue && limit.Value > 0)
            {
                return await finalQuery.Take(limit.Value).ToListAsync();
            }

            return await finalQuery.ToListAsync();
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

        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateContent(Guid id, ContentDto dto)
        {
            var content = await _context.Contents.FindAsync(id);
            if (content == null) return NotFound();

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

        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteContent(Guid id)
        {
            var content = await _context.Contents.FindAsync(id);
            if (content == null) return NotFound();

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
