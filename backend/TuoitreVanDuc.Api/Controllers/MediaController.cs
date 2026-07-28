using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MediaController : ControllerBase
    {
        private readonly string _uploadsFolder;

        public MediaController()
        {
            // Path to wwwroot/uploads
            _uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
        }

        // Upload media file
        [Authorize]
        [HttpPost("upload")]
        public async Task<IActionResult> Upload(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { message = "Vui lòng chọn file hình ảnh hợp lệ." });
            }

            // Ensure directory exists
            if (!Directory.Exists(_uploadsFolder))
            {
                Directory.CreateDirectory(_uploadsFolder);
            }

            // Generate unique filename
            var extension = Path.GetExtension(file.FileName);
            var uniqueName = $"{Guid.NewGuid()}{extension}";
            var filePath = Path.Combine(_uploadsFolder, uniqueName);

            // Save to disk
            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            // Construct public file URL
            var fileUrl = $"{Request.Scheme}://{Request.Host}/uploads/{uniqueName}";

            return Ok(new { url = fileUrl, fileName = uniqueName });
        }

        // List all uploaded media files
        [Authorize]
        [HttpGet]
        public IActionResult GetMediaFiles()
        {
            if (!Directory.Exists(_uploadsFolder))
            {
                return Ok(Enumerable.Empty<object>());
            }

            var directoryInfo = new DirectoryInfo(_uploadsFolder);
            var files = directoryInfo.GetFiles()
                .OrderByDescending(f => f.CreationTime)
                .Select(f => new
                {
                    FileName = f.Name,
                    Url = $"{Request.Scheme}://{Request.Host}/uploads/{f.Name}",
                    CreatedAt = f.CreationTime
                });

            return Ok(files);
        }

        // Delete a media file
        [Authorize]
        [HttpDelete("{fileName}")]
        public IActionResult DeleteMediaFile(string fileName)
        {
            var filePath = Path.Combine(_uploadsFolder, fileName);
            if (!System.IO.File.Exists(filePath))
            {
                return NotFound(new { message = "Không tìm thấy hình ảnh cần xóa." });
            }

            try
            {
                System.IO.File.Delete(filePath);
                return Ok(new { message = "Xóa hình ảnh thành công." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi khi xóa hình ảnh: {ex.Message}" });
            }
        }
    }
}
