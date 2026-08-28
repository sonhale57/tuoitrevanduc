using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;
using SixLabors.ImageSharp.Formats.Webp;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MediaController : ControllerBase
    {
        private readonly string _baseUploadsFolder;

        public MediaController()
        {
            _baseUploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads");
        }

        // Upload media file and convert to optimized WebP
        [Authorize]
        [HttpPost("upload")]
        public async Task<IActionResult> Upload(IFormFile file, [FromQuery] string source = "general")
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { message = "Vui lòng chọn file hình ảnh hợp lệ." });
            }

            // Normalize folder name based on source (posts, community, general)
            var folderName = source.ToLower() switch
            {
                "posts" => "posts",
                "post" => "posts",
                "community" => "community",
                "communitpost" => "community",
                "communitypost" => "community",
                _ => "general"
            };

            var targetFolder = Path.Combine(_baseUploadsFolder, folderName);

            // Ensure directory exists
            if (!Directory.Exists(targetFolder))
            {
                Directory.CreateDirectory(targetFolder);
            }

            // Generate unique filename with .webp extension
            var uniqueName = $"{Guid.NewGuid()}.webp";
            var filePath = Path.Combine(targetFolder, uniqueName);

            try
            {
                // Load, compress and save image as WebP using ImageSharp
                using (var image = await Image.LoadAsync(file.OpenReadStream()))
                {
                    // Optionally: Resize if image is too large (e.g., max width 1600px)
                    if (image.Width > 1600)
                    {
                        image.Mutate(x => x.Resize(new ResizeOptions
                        {
                            Size = new Size(1600, 0), // 0 preserves aspect ratio
                            Mode = ResizeMode.Max
                        }));
                    }

                    // Save as WebP with 75% quality for excellent quality-to-size ratio
                    var encoder = new WebpEncoder
                    {
                        Quality = 75,
                        Method = WebpEncodingMethod.BestQuality
                    };
                    await image.SaveAsync(filePath, encoder);
                }
            }
            catch (Exception ex)
            {
                // Fallback to direct copy if ImageSharp fails for any reason
                try
                {
                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await file.CopyToAsync(stream);
                    }
                }
                catch (Exception fallbackEx)
                {
                    return StatusCode(500, new { message = $"Lỗi khi xử lý hình ảnh: {fallbackEx.Message}" });
                }
            }

            // Construct public file URL including the subdirectory
            var fileUrl = $"{Request.Scheme}://{Request.Host}/uploads/{folderName}/{uniqueName}";

            return Ok(new { url = fileUrl, fileName = uniqueName, folder = folderName });
        }

        // List all uploaded media files filtered by folder
        [Authorize]
        [HttpGet]
        public IActionResult GetMediaFiles([FromQuery] string source = "")
        {
            if (!Directory.Exists(_baseUploadsFolder))
            {
                return Ok(Enumerable.Empty<object>());
            }

            // If a source is specified, look only inside that subdirectory.
            // Otherwise, scan all subdirectories.
            var foldersToScan = string.IsNullOrEmpty(source) 
                ? new[] { "general", "posts", "community" }
                : new[] { source.ToLower() switch {
                    "posts" => "posts",
                    "post" => "posts",
                    "community" => "community",
                    "communitypost" => "community",
                    _ => "general"
                  }};

            var allFiles = foldersToScan
                .Select(folder => Path.Combine(_baseUploadsFolder, folder))
                .Where(Directory.Exists)
                .SelectMany(folderPath => 
                {
                    var dirInfo = new DirectoryInfo(folderPath);
                    var folderName = dirInfo.Name;
                    return dirInfo.GetFiles()
                        .Select(f => new
                        {
                            FileName = f.Name,
                            Url = $"{Request.Scheme}://{Request.Host}/uploads/{folderName}/{f.Name}",
                            Folder = folderName,
                            CreatedAt = f.CreationTime
                        });
                })
                .OrderByDescending(f => f.CreatedAt)
                .ToList();

            return Ok(allFiles);
        }

        // Delete a media file
        [Authorize]
        [HttpDelete("{folder}/{fileName}")]
        public IActionResult DeleteMediaFile(string folder, string fileName)
        {
            var filePath = Path.Combine(_baseUploadsFolder, folder, fileName);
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
