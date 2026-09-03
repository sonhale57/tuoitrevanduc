using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GalleryImagesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public GalleryImagesController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<GalleryImage>>> GetAll()
        {
            return await _context.GalleryImages
                .OrderBy(g => g.DisplayOrder)
                .ThenByDescending(g => g.CreatedAt)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<GalleryImage>> GetById(Guid id)
        {
            var item = await _context.GalleryImages.FindAsync(id);
            if (item == null) return NotFound();
            return item;
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPost]
        public async Task<ActionResult<GalleryImage>> Create(GalleryImageDto dto)
        {
            var item = new GalleryImage
            {
                Title = dto.Title,
                ImageUrl = dto.ImageUrl,
                Description = dto.Description,
                DisplayOrder = dto.DisplayOrder,
                IsActive = dto.IsActive,
                CreatedAt = DateTime.UtcNow
            };
            _context.GalleryImages.Add(item);
            await _context.SaveChangesAsync();
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, GalleryImageDto dto)
        {
            var item = await _context.GalleryImages.FindAsync(id);
            if (item == null) return NotFound();

            item.Title = dto.Title;
            item.ImageUrl = dto.ImageUrl;
            item.Description = dto.Description;
            item.DisplayOrder = dto.DisplayOrder;
            item.IsActive = dto.IsActive;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var item = await _context.GalleryImages.FindAsync(id);
            if (item == null) return NotFound();
            _context.GalleryImages.Remove(item);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class GalleryImageDto
    {
        public string Title { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int DisplayOrder { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }
}
