using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CategoriesController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public CategoriesController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/categories
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Category>>> GetCategories()
        {
            return await _context.Categories
                .OrderBy(c => c.DisplayOrder)
                .ThenBy(c => c.Name)
                .ToListAsync();
        }

        // GET: api/categories/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Category>> GetCategory(Guid id)
        {
            var category = await _context.Categories.FindAsync(id);
            if (category == null) return NotFound();
            return category;
        }

        // GET: api/categories/slug/{slug}
        [HttpGet("slug/{slug}")]
        public async Task<ActionResult<Category>> GetCategoryBySlug(string slug)
        {
            var category = await _context.Categories.FirstOrDefaultAsync(c => c.Slug == slug);
            if (category == null) return NotFound();
            return category;
        }

        // POST: api/categories (Admin only)
        [Authorize(Roles = "Admin,admin")]
        [HttpPost]
        public async Task<ActionResult<Category>> CreateCategory(CategoryDto dto)
        {
            if (string.IsNullOrEmpty(dto.Name))
            {
                return BadRequest(new { message = "Tên danh mục không được để trống." });
            }

            var uniqueSlug = await GenerateUniqueCategorySlugAsync(string.IsNullOrEmpty(dto.Slug) ? dto.Name : dto.Slug);

            var category = new Category
            {
                Name = dto.Name,
                Slug = uniqueSlug,
                Description = dto.Description,
                DisplayOrder = dto.DisplayOrder,
                CreatedAt = DateTime.UtcNow
            };

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCategory), new { id = category.Id }, category);
        }

        // PUT: api/categories/{id} (Admin only)
        [Authorize(Roles = "Admin,admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCategory(Guid id, CategoryDto dto)
        {
            var category = await _context.Categories.FindAsync(id);
            if (category == null) return NotFound();

            if (string.IsNullOrEmpty(dto.Name))
            {
                return BadRequest(new { message = "Tên danh mục không được để trống." });
            }

            var uniqueSlug = await GenerateUniqueCategorySlugAsync(string.IsNullOrEmpty(dto.Slug) ? dto.Name : dto.Slug, id);

            category.Name = dto.Name;
            category.Slug = uniqueSlug;
            category.Description = dto.Description;
            category.DisplayOrder = dto.DisplayOrder;

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // DELETE: api/categories/{id} (Admin only)
        [Authorize(Roles = "Admin,admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCategory(Guid id)
        {
            var category = await _context.Categories.FindAsync(id);
            if (category == null) return NotFound();

            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        private async Task<string> GenerateUniqueCategorySlugAsync(string phrase, Guid? excludeId = null)
        {
            var baseSlug = Helpers.SlugHelper.GenerateSlug(phrase);
            if (string.IsNullOrEmpty(baseSlug)) baseSlug = "danh-muc";
            
            var slug = baseSlug;
            int counter = 1;
            while (await _context.Categories.AnyAsync(c => c.Slug == slug && (excludeId == null || c.Id != excludeId.Value)))
            {
                slug = $"{baseSlug}-{counter}";
                counter++;
            }
            return slug;
        }
    }

    public class CategoryDto
    {
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Description { get; set; }
        public int DisplayOrder { get; set; }
    }
}
