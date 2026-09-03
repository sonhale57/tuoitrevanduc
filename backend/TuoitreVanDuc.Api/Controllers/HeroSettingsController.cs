using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HeroSettingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public HeroSettingsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<HeroSetting>>> GetAll()
        {
            return await _context.HeroSettings
                .OrderBy(h => h.DisplayOrder)
                .ThenByDescending(h => h.CreatedAt)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<HeroSetting>> GetById(Guid id)
        {
            var item = await _context.HeroSettings.FindAsync(id);
            if (item == null) return NotFound();
            return item;
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPost]
        public async Task<ActionResult<HeroSetting>> Create(HeroSettingDto dto)
        {
            var item = new HeroSetting
            {
                Title = dto.Title,
                Subtitle = dto.Subtitle,
                ImageUrl = dto.ImageUrl,
                ButtonText = dto.ButtonText,
                ButtonLink = dto.ButtonLink,
                IsActive = dto.IsActive,
                DisplayOrder = dto.DisplayOrder,
                CreatedAt = DateTime.UtcNow
            };
            _context.HeroSettings.Add(item);
            await _context.SaveChangesAsync();
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, HeroSettingDto dto)
        {
            var item = await _context.HeroSettings.FindAsync(id);
            if (item == null) return NotFound();

            item.Title = dto.Title;
            item.Subtitle = dto.Subtitle;
            item.ImageUrl = dto.ImageUrl;
            item.ButtonText = dto.ButtonText;
            item.ButtonLink = dto.ButtonLink;
            item.IsActive = dto.IsActive;
            item.DisplayOrder = dto.DisplayOrder;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(Guid id)
        {
            var item = await _context.HeroSettings.FindAsync(id);
            if (item == null) return NotFound();
            _context.HeroSettings.Remove(item);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class HeroSettingDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Subtitle { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? ButtonText { get; set; }
        public string? ButtonLink { get; set; }
        public bool IsActive { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;
    }
}
