using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class VideoPlaylistsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public VideoPlaylistsController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<VideoPlaylist>>> GetAll()
        {
            return await _context.VideoPlaylists
                .OrderBy(v => v.DisplayOrder)
                .ThenByDescending(v => v.CreatedAt)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<VideoPlaylist>> GetById(Guid id)
        {
            var item = await _context.VideoPlaylists.FindAsync(id);
            if (item == null) return NotFound();
            return item;
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPost]
        public async Task<ActionResult<VideoPlaylist>> Create(VideoPlaylistDto dto)
        {
            var item = new VideoPlaylist
            {
                Title = dto.Title,
                YoutubeUrl = dto.YoutubeUrl,
                Description = dto.Description,
                DisplayOrder = dto.DisplayOrder,
                IsActive = dto.IsActive,
                CreatedAt = DateTime.UtcNow
            };
            _context.VideoPlaylists.Add(item);
            await _context.SaveChangesAsync();
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }

        [Authorize(Roles = "Admin,admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(Guid id, VideoPlaylistDto dto)
        {
            var item = await _context.VideoPlaylists.FindAsync(id);
            if (item == null) return NotFound();

            item.Title = dto.Title;
            item.YoutubeUrl = dto.YoutubeUrl;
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
            var item = await _context.VideoPlaylists.FindAsync(id);
            if (item == null) return NotFound();
            _context.VideoPlaylists.Remove(item);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }

    public class VideoPlaylistDto
    {
        public string Title { get; set; } = string.Empty;
        public string YoutubeUrl { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int DisplayOrder { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }
}
