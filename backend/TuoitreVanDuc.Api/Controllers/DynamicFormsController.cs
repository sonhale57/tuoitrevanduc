using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Helpers;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DynamicFormsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DynamicFormsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private void EnsureTablesCreated()
        {
            try
            {
                var conn = _context.Database.GetDbConnection();
                if (conn.State != System.Data.ConnectionState.Open)
                {
                    conn.Open();
                }
                using var cmd = conn.CreateCommand();
                cmd.CommandText = @"
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DynamicForms')
                    BEGIN
                        CREATE TABLE [dbo].[DynamicForms] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [Title] nvarchar(255) NOT NULL DEFAULT '',
                            [Slug] nvarchar(255) NOT NULL DEFAULT '',
                            [Description] nvarchar(max) NULL,
                            [FormCategory] nvarchar(50) NOT NULL DEFAULT 'General',
                            [IsActive] bit NOT NULL DEFAULT 1,
                            [RequireFullName] bit NOT NULL DEFAULT 1,
                            [ShowDharmaName] bit NOT NULL DEFAULT 1,
                            [RequireDharmaName] bit NOT NULL DEFAULT 0,
                            [ShowBirthYear] bit NOT NULL DEFAULT 1,
                            [RequireBirthYear] bit NOT NULL DEFAULT 0,
                            [ShowIdentityCard] bit NOT NULL DEFAULT 1,
                            [RequireIdentityCard] bit NOT NULL DEFAULT 0,
                            [RequirePhoneNumber] bit NOT NULL DEFAULT 1,
                            [ShowGender] bit NOT NULL DEFAULT 1,
                            [RequireGender] bit NOT NULL DEFAULT 0,
                            [ShowAddress] bit NOT NULL DEFAULT 1,
                            [RequireAddress] bit NOT NULL DEFAULT 0,
                            [Custom1_Label] nvarchar(255) NULL,
                            [Custom1_Required] bit NOT NULL DEFAULT 0,
                            [Custom2_Label] nvarchar(255) NULL,
                            [Custom2_Required] bit NOT NULL DEFAULT 0,
                            [Custom3_Label] nvarchar(255) NULL,
                            [Custom3_Required] bit NOT NULL DEFAULT 0,
                            [Custom4_Label] nvarchar(255) NULL,
                            [Custom4_Required] bit NOT NULL DEFAULT 0,
                            [Custom5_Label] nvarchar(255) NULL,
                            [Custom5_Required] bit NOT NULL DEFAULT 0,
                            [Custom6_Label] nvarchar(255) NULL,
                            [Custom6_Required] bit NOT NULL DEFAULT 0,
                            [Custom7_Label] nvarchar(255) NULL,
                            [Custom7_Required] bit NOT NULL DEFAULT 0,
                            [Custom8_Label] nvarchar(255) NULL,
                            [Custom8_Required] bit NOT NULL DEFAULT 0,
                            [Custom9_Label] nvarchar(255) NULL,
                            [Custom9_Required] bit NOT NULL DEFAULT 0,
                            [Custom10_Label] nvarchar(255) NULL,
                            [Custom10_Required] bit NOT NULL DEFAULT 0,
                            [QuyYDate] nvarchar(max) NULL,
                            [CreatedAt] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('DynamicForms') AND name = 'QuyYDate')
                        BEGIN
                            ALTER TABLE [DynamicForms] ADD [QuyYDate] nvarchar(max) NULL;
                        END
                    END

                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DynamicFormSubmissions')
                    BEGIN
                        CREATE TABLE [dbo].[DynamicFormSubmissions] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [FormId] uniqueidentifier NOT NULL,
                            [RegistrationNumber] int NOT NULL DEFAULT 0,
                            [FullName] nvarchar(255) NOT NULL DEFAULT '',
                            [DharmaName] nvarchar(255) NULL,
                            [BirthYear] int NULL,
                            [IdentityCard] nvarchar(50) NULL,
                            [PhoneNumber] nvarchar(20) NOT NULL DEFAULT '',
                            [Gender] nvarchar(10) NULL,
                            [Address] nvarchar(500) NULL,
                            [Custom1_Value] nvarchar(max) NULL,
                            [Custom2_Value] nvarchar(max) NULL,
                            [Custom3_Value] nvarchar(max) NULL,
                            [Custom4_Value] nvarchar(max) NULL,
                            [Custom5_Value] nvarchar(max) NULL,
                            [Custom6_Value] nvarchar(max) NULL,
                            [Custom7_Value] nvarchar(max) NULL,
                            [Custom8_Value] nvarchar(max) NULL,
                            [Custom9_Value] nvarchar(max) NULL,
                            [Custom10_Value] nvarchar(max) NULL,
                            [Status] nvarchar(50) NOT NULL DEFAULT 'Submitted',
                            [SubmittedAt] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END
                    ELSE
                    BEGIN
                        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('DynamicFormSubmissions') AND name = 'RegistrationNumber')
                        BEGIN
                            ALTER TABLE [DynamicFormSubmissions] ADD [RegistrationNumber] int NOT NULL DEFAULT 0;
                        END

                        EXEC(N'
                            IF EXISTS (SELECT 1 FROM [DynamicFormSubmissions] WHERE [RegistrationNumber] = 0)
                            BEGIN
                                ;WITH Numbered AS (
                                    SELECT [Id], ROW_NUMBER() OVER (PARTITION BY [FormId] ORDER BY [SubmittedAt] ASC, [Id] ASC) AS RN
                                    FROM [DynamicFormSubmissions]
                                )
                                UPDATE s
                                SET s.[RegistrationNumber] = n.RN
                                FROM [DynamicFormSubmissions] s
                                INNER JOIN Numbered n ON s.[Id] = n.[Id]
                                WHERE s.[RegistrationNumber] = 0;
                            END
                        ');
                    END
                ";
                cmd.ExecuteNonQuery();
            }
            catch { }
        }

        // ==========================================
        // ADMIN ENDPOINTS
        // ==========================================

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAllForms([FromQuery] string? category)
        {
            EnsureTablesCreated();
            var query = _context.DynamicForms.AsQueryable();

            if (!string.IsNullOrWhiteSpace(category))
            {
                query = query.Where(f => f.FormCategory == category);
            }

            var forms = await query
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();

            // Include submission counts
            var counts = await _context.DynamicFormSubmissions
                .GroupBy(s => s.FormId)
                .Select(g => new { FormId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.FormId, x => x.Count);

            var result = forms.Select(f => new
            {
                f.Id,
                f.Title,
                f.Slug,
                f.Description,
                f.FormCategory,
                f.IsActive,
                f.RequireFullName,
                f.ShowDharmaName,
                f.RequireDharmaName,
                f.ShowBirthYear,
                f.RequireBirthYear,
                f.ShowIdentityCard,
                f.RequireIdentityCard,
                f.RequirePhoneNumber,
                f.ShowGender,
                f.RequireGender,
                f.ShowAddress,
                f.RequireAddress,
                f.Custom1_Label, f.Custom1_Required,
                f.Custom2_Label, f.Custom2_Required,
                f.Custom3_Label, f.Custom3_Required,
                f.Custom4_Label, f.Custom4_Required,
                f.Custom5_Label, f.Custom5_Required,
                f.Custom6_Label, f.Custom6_Required,
                f.Custom7_Label, f.Custom7_Required,
                f.Custom8_Label, f.Custom8_Required,
                f.Custom9_Label, f.Custom9_Required,
                f.Custom10_Label, f.Custom10_Required,
                f.CreatedAt,
                submissionCount = counts.ContainsKey(f.Id) ? counts[f.Id] : 0
            });

            return Ok(result);
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetFormById(Guid id)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FindAsync(id);
            if (form == null) return NotFound("Không tìm thấy form.");
            return Ok(form);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateForm([FromBody] DynamicForm formDto)
        {
            EnsureTablesCreated();
            if (string.IsNullOrWhiteSpace(formDto.Title))
            {
                return BadRequest("Tiêu đề form không được để trống.");
            }

            // Custom Slug or Auto-generate
            string slug;
            if (!string.IsNullOrWhiteSpace(formDto.Slug))
            {
                slug = SlugHelper.GenerateSlug(formDto.Slug.Trim());
                if (await _context.DynamicForms.AnyAsync(f => f.Slug == slug))
                {
                    return BadRequest($"Đường dẫn (Slug) '{slug}' đã được sử dụng. Vui lòng chọn đường dẫn khác.");
                }
            }
            else
            {
                var baseSlug = SlugHelper.GenerateSlug(formDto.Title);
                slug = baseSlug;
                var counter = 1;
                while (await _context.DynamicForms.AnyAsync(f => f.Slug == slug))
                {
                    slug = $"{baseSlug}-{counter++}";
                }
            }

            var form = new DynamicForm
            {
                Title = formDto.Title.Trim(),
                Slug = slug,
                Description = formDto.Description,
                FormCategory = string.IsNullOrWhiteSpace(formDto.FormCategory) ? "General" : formDto.FormCategory,
                QuyYDate = formDto.QuyYDate,
                IsActive = formDto.IsActive,
                
                // Fixed fields
                RequireFullName = formDto.RequireFullName,
                ShowDharmaName = formDto.ShowDharmaName,
                RequireDharmaName = formDto.RequireDharmaName,
                ShowBirthYear = formDto.ShowBirthYear,
                RequireBirthYear = formDto.RequireBirthYear,
                ShowIdentityCard = formDto.ShowIdentityCard,
                RequireIdentityCard = formDto.RequireIdentityCard,
                RequirePhoneNumber = formDto.RequirePhoneNumber,
                ShowGender = formDto.ShowGender,
                RequireGender = formDto.RequireGender,
                ShowAddress = formDto.ShowAddress,
                RequireAddress = formDto.RequireAddress,

                // Custom 10 fields
                Custom1_Label = formDto.Custom1_Label, Custom1_Required = formDto.Custom1_Required,
                Custom2_Label = formDto.Custom2_Label, Custom2_Required = formDto.Custom2_Required,
                Custom3_Label = formDto.Custom3_Label, Custom3_Required = formDto.Custom3_Required,
                Custom4_Label = formDto.Custom4_Label, Custom4_Required = formDto.Custom4_Required,
                Custom5_Label = formDto.Custom5_Label, Custom5_Required = formDto.Custom5_Required,
                Custom6_Label = formDto.Custom6_Label, Custom6_Required = formDto.Custom6_Required,
                Custom7_Label = formDto.Custom7_Label, Custom7_Required = formDto.Custom7_Required,
                Custom8_Label = formDto.Custom8_Label, Custom8_Required = formDto.Custom8_Required,
                Custom9_Label = formDto.Custom9_Label, Custom9_Required = formDto.Custom9_Required,
                Custom10_Label = formDto.Custom10_Label, Custom10_Required = formDto.Custom10_Required,

                CreatedAt = DateTimeHelper.VietnamNow
            };

            _context.DynamicForms.Add(form);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetFormById), new { id = form.Id }, form);
        }

        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateForm(Guid id, [FromBody] DynamicForm formDto)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FindAsync(id);
            if (form == null) return NotFound("Không tìm thấy form.");

            // Custom Slug validation if changed
            if (!string.IsNullOrWhiteSpace(formDto.Slug))
            {
                var newSlug = SlugHelper.GenerateSlug(formDto.Slug.Trim());
                if (newSlug != form.Slug && await _context.DynamicForms.AnyAsync(f => f.Slug == newSlug && f.Id != id))
                {
                    return BadRequest($"Đường dẫn (Slug) '{newSlug}' đã tồn tại. Vui lòng chọn đường dẫn khác.");
                }
                form.Slug = newSlug;
            }

            form.Title = formDto.Title.Trim();
            form.Description = formDto.Description;
            form.FormCategory = string.IsNullOrWhiteSpace(formDto.FormCategory) ? "General" : formDto.FormCategory;
            form.QuyYDate = formDto.QuyYDate;
            form.IsActive = formDto.IsActive;

            // Update fixed fields config
            form.RequireFullName = formDto.RequireFullName;
            form.ShowDharmaName = formDto.ShowDharmaName;
            form.RequireDharmaName = formDto.RequireDharmaName;
            form.ShowBirthYear = formDto.ShowBirthYear;
            form.RequireBirthYear = formDto.RequireBirthYear;
            form.ShowIdentityCard = formDto.ShowIdentityCard;
            form.RequireIdentityCard = formDto.RequireIdentityCard;
            form.RequirePhoneNumber = formDto.RequirePhoneNumber;
            form.ShowGender = formDto.ShowGender;
            form.RequireGender = formDto.RequireGender;
            form.ShowAddress = formDto.ShowAddress;
            form.RequireAddress = formDto.RequireAddress;

            // Update 10 custom fields
            form.Custom1_Label = formDto.Custom1_Label; form.Custom1_Required = formDto.Custom1_Required;
            form.Custom2_Label = formDto.Custom2_Label; form.Custom2_Required = formDto.Custom2_Required;
            form.Custom3_Label = formDto.Custom3_Label; form.Custom3_Required = formDto.Custom3_Required;
            form.Custom4_Label = formDto.Custom4_Label; form.Custom4_Required = formDto.Custom4_Required;
            form.Custom5_Label = formDto.Custom5_Label; form.Custom5_Required = formDto.Custom5_Required;
            form.Custom6_Label = formDto.Custom6_Label; form.Custom6_Required = formDto.Custom6_Required;
            form.Custom7_Label = formDto.Custom7_Label; form.Custom7_Required = formDto.Custom7_Required;
            form.Custom8_Label = formDto.Custom8_Label; form.Custom8_Required = formDto.Custom8_Required;
            form.Custom9_Label = formDto.Custom9_Label; form.Custom9_Required = formDto.Custom9_Required;
            form.Custom10_Label = formDto.Custom10_Label; form.Custom10_Required = formDto.Custom10_Required;

            await _context.SaveChangesAsync();
            return Ok(form);
        }

        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteForm(Guid id)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FindAsync(id);
            if (form == null) return NotFound("Không tìm thấy form.");

            var submissions = await _context.DynamicFormSubmissions.Where(s => s.FormId == id).ToListAsync();
            _context.DynamicFormSubmissions.RemoveRange(submissions);

            _context.DynamicForms.Remove(form);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        [HttpGet("{id}/submissions")]
        [Authorize]
        public async Task<IActionResult> GetSubmissions(Guid id, [FromQuery] string? search)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FindAsync(id);
            if (form == null) return NotFound("Không tìm thấy form.");

            var query = _context.DynamicFormSubmissions
                .Where(s => s.FormId == id);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                var isNumericSearch = int.TryParse(s.TrimStart('#'), out var sttNumber);
                query = query.Where(sub =>
                    (isNumericSearch && sub.RegistrationNumber == sttNumber) ||
                    sub.FullName.ToLower().Contains(s) ||
                    (sub.PhoneNumber != null && sub.PhoneNumber.Contains(s)) ||
                    (sub.IdentityCard != null && sub.IdentityCard.Contains(s)) ||
                    (sub.DharmaName != null && sub.DharmaName.ToLower().Contains(s)));
            }

            var items = await query.OrderByDescending(sub => sub.SubmittedAt).ToListAsync();

            return Ok(new
            {
                form,
                submissions = items
            });
        }

        [HttpPut("submissions/{submissionId}/status")]
        [Authorize]
        public async Task<IActionResult> UpdateSubmissionStatus(Guid submissionId, [FromBody] StatusDto dto)
        {
            EnsureTablesCreated();
            var sub = await _context.DynamicFormSubmissions.FindAsync(submissionId);
            if (sub == null) return NotFound("Không tìm thấy bản đăng ký.");

            sub.Status = dto.Status;
            await _context.SaveChangesAsync();
            return Ok(sub);
        }

        [HttpPut("submissions/{submissionId}/dharma-name")]
        [Authorize]
        public async Task<IActionResult> UpdateSubmissionDharmaName(Guid submissionId, [FromBody] DharmaNameDto dto)
        {
            EnsureTablesCreated();
            var sub = await _context.DynamicFormSubmissions.FindAsync(submissionId);
            if (sub == null) return NotFound("Không tìm thấy bản đăng ký.");

            sub.DharmaName = dto.DharmaName;

            await _context.SaveChangesAsync();
            return Ok(sub);
        }

        [HttpPut("submissions/{submissionId}")]
        [Authorize]
        public async Task<IActionResult> UpdateSubmission(Guid submissionId, [FromBody] DynamicFormSubmission dto)
        {
            EnsureTablesCreated();
            var sub = await _context.DynamicFormSubmissions.FindAsync(submissionId);
            if (sub == null) return NotFound("Không tìm thấy bản đăng ký.");

            sub.FullName = dto.FullName?.Trim() ?? sub.FullName;
            sub.PhoneNumber = dto.PhoneNumber?.Trim() ?? sub.PhoneNumber;
            sub.DharmaName = dto.DharmaName;
            sub.BirthYear = dto.BirthYear;
            sub.IdentityCard = dto.IdentityCard?.Trim();
            sub.Gender = dto.Gender;
            sub.Address = dto.Address;

            sub.Custom1_Value = dto.Custom1_Value;
            sub.Custom2_Value = dto.Custom2_Value;
            sub.Custom3_Value = dto.Custom3_Value;
            sub.Custom4_Value = dto.Custom4_Value;
            sub.Custom5_Value = dto.Custom5_Value;
            sub.Custom6_Value = dto.Custom6_Value;
            sub.Custom7_Value = dto.Custom7_Value;
            sub.Custom8_Value = dto.Custom8_Value;
            sub.Custom9_Value = dto.Custom9_Value;
            sub.Custom10_Value = dto.Custom10_Value;

            await _context.SaveChangesAsync();
            return Ok(sub);
        }

        [HttpDelete("submissions/{submissionId}")]
        [Authorize]
        public async Task<IActionResult> DeleteSubmission(Guid submissionId)
        {
            EnsureTablesCreated();
            var sub = await _context.DynamicFormSubmissions.FindAsync(submissionId);
            if (sub == null) return NotFound("Không tìm thấy bản đăng ký.");

            _context.DynamicFormSubmissions.Remove(sub);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // ==========================================
        // PUBLIC ENDPOINTS
        // ==========================================

        [HttpGet("public/{slug}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetPublicFormBySlug(string slug)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FirstOrDefaultAsync(f => f.Slug == slug);
            if (form == null)
            {
                return NotFound(new { message = "Không tìm thấy biểu mẫu đăng ký này." });
            }

            var isClosed = !form.IsActive;
            var closedReason = isClosed ? "Form đăng ký hiện đang tạm đóng." : "";

            return Ok(new
            {
                form,
                isClosed,
                closedReason
            });
        }

        [HttpPost("public/{slug}/submit")]
        [AllowAnonymous]
        public async Task<IActionResult> SubmitPublicForm(string slug, [FromBody] DynamicFormSubmission dto)
        {
            EnsureTablesCreated();
            var form = await _context.DynamicForms.FirstOrDefaultAsync(f => f.Slug == slug);
            if (form == null) return NotFound("Form đăng ký không tồn tại.");

            if (!form.IsActive)
            {
                return BadRequest("Form đăng ký hiện đang tạm đóng.");
            }

            // Validate fixed required fields
            if (form.RequireFullName && string.IsNullOrWhiteSpace(dto.FullName))
            {
                return BadRequest("Họ và tên là bắt buộc.");
            }
            if (form.RequirePhoneNumber && string.IsNullOrWhiteSpace(dto.PhoneNumber))
            {
                return BadRequest("Số điện thoại là bắt buộc.");
            }
            if (form.ShowDharmaName && form.RequireDharmaName && string.IsNullOrWhiteSpace(dto.DharmaName))
            {
                return BadRequest("Pháp danh là bắt buộc.");
            }
            if (form.ShowBirthYear && form.RequireBirthYear && (!dto.BirthYear.HasValue || dto.BirthYear <= 1900))
            {
                return BadRequest("Năm sinh là bắt buộc.");
            }
            if (form.ShowIdentityCard && form.RequireIdentityCard && string.IsNullOrWhiteSpace(dto.IdentityCard))
            {
                return BadRequest("Số CCCD là bắt buộc.");
            }
            if (form.ShowGender && form.RequireGender && string.IsNullOrWhiteSpace(dto.Gender))
            {
                return BadRequest("Giới tính là bắt buộc.");
            }
            if (form.ShowAddress && form.RequireAddress && string.IsNullOrWhiteSpace(dto.Address))
            {
                return BadRequest("Địa chỉ là bắt buộc.");
            }

            // Validate custom required fields
            if (!string.IsNullOrEmpty(form.Custom1_Label) && form.Custom1_Required && string.IsNullOrWhiteSpace(dto.Custom1_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom1_Label}");
            if (!string.IsNullOrEmpty(form.Custom2_Label) && form.Custom2_Required && string.IsNullOrWhiteSpace(dto.Custom2_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom2_Label}");
            if (!string.IsNullOrEmpty(form.Custom3_Label) && form.Custom3_Required && string.IsNullOrWhiteSpace(dto.Custom3_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom3_Label}");
            if (!string.IsNullOrEmpty(form.Custom4_Label) && form.Custom4_Required && string.IsNullOrWhiteSpace(dto.Custom4_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom4_Label}");
            if (!string.IsNullOrEmpty(form.Custom5_Label) && form.Custom5_Required && string.IsNullOrWhiteSpace(dto.Custom5_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom5_Label}");
            if (!string.IsNullOrEmpty(form.Custom6_Label) && form.Custom6_Required && string.IsNullOrWhiteSpace(dto.Custom6_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom6_Label}");
            if (!string.IsNullOrEmpty(form.Custom7_Label) && form.Custom7_Required && string.IsNullOrWhiteSpace(dto.Custom7_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom7_Label}");
            if (!string.IsNullOrEmpty(form.Custom8_Label) && form.Custom8_Required && string.IsNullOrWhiteSpace(dto.Custom8_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom8_Label}");
            if (!string.IsNullOrEmpty(form.Custom9_Label) && form.Custom9_Required && string.IsNullOrWhiteSpace(dto.Custom9_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom9_Label}");
            if (!string.IsNullOrEmpty(form.Custom10_Label) && form.Custom10_Required && string.IsNullOrWhiteSpace(dto.Custom10_Value))
                return BadRequest($"Vui lòng nhập: {form.Custom10_Label}");

            var maxNumber = await _context.DynamicFormSubmissions
                .Where(s => s.FormId == form.Id)
                .MaxAsync(s => (int?)s.RegistrationNumber) ?? 0;

            var submission = new DynamicFormSubmission
            {
                FormId = form.Id,
                RegistrationNumber = maxNumber + 1,
                FullName = dto.FullName.Trim(),
                DharmaName = dto.DharmaName,
                BirthYear = dto.BirthYear,
                IdentityCard = dto.IdentityCard?.Trim(),
                PhoneNumber = dto.PhoneNumber.Trim(),
                Gender = dto.Gender,
                Address = dto.Address,

                Custom1_Value = dto.Custom1_Value,
                Custom2_Value = dto.Custom2_Value,
                Custom3_Value = dto.Custom3_Value,
                Custom4_Value = dto.Custom4_Value,
                Custom5_Value = dto.Custom5_Value,
                Custom6_Value = dto.Custom6_Value,
                Custom7_Value = dto.Custom7_Value,
                Custom8_Value = dto.Custom8_Value,
                Custom9_Value = dto.Custom9_Value,
                Custom10_Value = dto.Custom10_Value,

                Status = "Submitted",
                SubmittedAt = DateTimeHelper.VietnamNow
            };

            _context.DynamicFormSubmissions.Add(submission);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đăng ký thành công!",
                submissionId = submission.Id,
                registrationNumber = submission.RegistrationNumber
            });
        }

        public class StatusDto
        {
            public string Status { get; set; } = "Submitted";
        }

        public class DharmaNameDto
        {
            public string? DharmaName { get; set; }
        }
    }
}
