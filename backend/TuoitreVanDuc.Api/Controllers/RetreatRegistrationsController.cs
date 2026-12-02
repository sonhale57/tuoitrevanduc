using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using TuoitreVanDuc.Api.Helpers;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RetreatRegistrationsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public RetreatRegistrationsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private static readonly System.Threading.SemaphoreSlim _registrationLock = new System.Threading.SemaphoreSlim(1, 1);

        // Public registration for a retreat
        [HttpPost("retreats/{retreatId}/register")]
        public async Task<IActionResult> RegisterForRetreat(Guid retreatId, [FromBody] RegisterRetreatDto dto)
        {
            await _registrationLock.WaitAsync();
            try
            {
                var retreat = await _context.Retreats.FindAsync(retreatId);
                if (retreat == null) return NotFound(new { message = "Không tìm thấy khóa tu." });

                if (!retreat.IsActive)
                {
                    return BadRequest(new { message = "Khóa tu này hiện đang đóng đăng ký." });
                }

                if (retreat.StartDate <= DateTime.UtcNow)
                {
                    return BadRequest(new { message = "Khóa tu đã bắt đầu hoặc đã kết thúc, không còn mở đăng ký." });
                }

                // Check capacity limit
                var activeRegistrationsCount = await _context.RetreatRegistrations
                    .CountAsync(rr => rr.RetreatId == retreatId && rr.Status != "Cancelled");

                if (activeRegistrationsCount >= retreat.Quantity)
                {
                    return BadRequest(new { message = "Khóa tu đã đủ số lượng người đăng ký." });
                }

                // Get logged-in user if authenticated
                Guid? userId = null;
                var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
                if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
                {
                    userId = parsedUserId;
                }

                // Check if Member already exists by IdentityCard (CCCD)
                var member = await _context.Members.FirstOrDefaultAsync(m => m.IdentityCard == dto.IdentityCard);
                if (member != null)
                {
                    // Check if they are already registered for this retreat
                    var existingRegistration = await _context.RetreatRegistrations
                        .Include(rr => rr.Retreat)
                        .FirstOrDefaultAsync(rr => rr.RetreatId == retreatId && rr.MemberId == member.Id && rr.Status != "Cancelled");
                    if (existingRegistration != null)
                    {
                        existingRegistration.Member = member;
                        return Ok(existingRegistration);
                    }
                }

                if (member == null)
                {
                    // Create new Member
                    member = new Member
                    {
                        FullName = dto.FullName,
                        DharmaName = dto.DharmaName,
                        PhoneNumber = dto.PhoneNumber,
                        EmergencyPhone = dto.EmergencyPhone,
                        IdentityCard = dto.IdentityCard,
                        Gender = dto.Gender,
                        BirthYear = dto.BirthYear,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Members.Add(member);
                }
                else
                {
                    // Update phone numbers if changed
                    if (member.PhoneNumber != dto.PhoneNumber)
                    {
                        member.PhoneNumber = dto.PhoneNumber;
                    }
                    if (member.EmergencyPhone != dto.EmergencyPhone)
                    {
                        member.EmergencyPhone = dto.EmergencyPhone;
                    }
                    // Update other details too if they differ
                    member.FullName = dto.FullName;
                    member.DharmaName = dto.DharmaName;
                    member.Gender = dto.Gender;
                    member.BirthYear = dto.BirthYear;
                }

                // Save Member
                await _context.SaveChangesAsync();

                // Get the maximum registration number for this retreat to issue the next sequence number (STT)
                var maxRegNumber = await _context.RetreatRegistrations
                    .Where(rr => rr.RetreatId == retreatId)
                    .MaxAsync(rr => (int?)rr.RegistrationNumber) ?? 0;

                // Convert time to Vietnam timezone (UTC+7)
                var timeZoneId = OperatingSystem.IsWindows() ? "SE Asia Standard Time" : "Asia/Ho_Chi_Minh";
                var tz = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
                var localNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);

                // Determine initial status based on retreat cost
                var initialStatus = retreat.Cost == 0 ? "PendingConfirmation" : "Registered";

                var registration = new RetreatRegistration
                {
                    RetreatId = retreatId,
                    MemberId = member.Id,
                    BorrowAoTrang = dto.BorrowAoTrang,
                    ReferralRegistrationId = dto.ReferralRegistrationId,
                    RegistrationNumber = maxRegNumber + 1,
                    PickupPoint = dto.PickupPoint,
                    Status = initialStatus,
                    Notes = dto.Notes,
                    UserId = userId,
                    RegistrationTime = DateTimeHelper.VietnamNow
                };

                _context.RetreatRegistrations.Add(registration);

                // Increment registered count
                retreat.RegisteredCount = activeRegistrationsCount + 1;

                await _context.SaveChangesAsync();
                registration.Member = member;
                registration.Retreat = retreat;

                return Ok(registration);
            }
            finally
            {
                _registrationLock.Release();
            }
        }

        // Admin view members history
        [Authorize]
        [HttpGet("members")]
        public async Task<ActionResult> GetMembers()
        {
            if (!await HasPermissionAsync("read"))
            {
                return Forbid();
            }

            var members = await _context.Members
                .Select(m => new
                {
                    m.Id,
                    m.FullName,
                    m.DharmaName,
                    m.PhoneNumber,
                    m.EmergencyPhone,
                    m.IdentityCard,
                    m.Gender,
                    m.BirthYear,
                    m.CreatedAt,
                    TotalRegistrations = _context.RetreatRegistrations.Count(r => r.MemberId == m.Id),
                    ParticipatedCount = _context.RetreatRegistrations.Count(r => r.MemberId == m.Id && r.Status == "Approved")
                })
                .OrderByDescending(m => m.ParticipatedCount)
                .ToListAsync();

            return Ok(members);
        }

        [HttpPut("members/{id}")]
        public async Task<ActionResult> UpdateMember(Guid id, [FromBody] UpdateMemberDto dto)
        {
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var member = await _context.Members.FindAsync(id);
            if (member == null) return NotFound(new { message = "Không tìm thấy tu sinh." });

            if (!string.IsNullOrWhiteSpace(dto.IdentityCard) && dto.IdentityCard != member.IdentityCard)
            {
                var duplicate = await _context.Members.AnyAsync(m => m.IdentityCard == dto.IdentityCard && m.Id != id);
                if (duplicate)
                {
                    return BadRequest(new { message = "Số CCCD này đã tồn tại ở tu sinh khác." });
                }
            }

            member.FullName = dto.FullName?.Trim() ?? member.FullName;
            member.DharmaName = dto.DharmaName?.Trim();
            member.PhoneNumber = dto.PhoneNumber?.Trim() ?? member.PhoneNumber;
            member.EmergencyPhone = dto.EmergencyPhone?.Trim();
            member.IdentityCard = dto.IdentityCard?.Trim() ?? member.IdentityCard;
            member.Gender = dto.Gender ?? member.Gender;
            if (dto.BirthYear.HasValue)
            {
                member.BirthYear = dto.BirthYear.Value;
            }

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật thông tin tu sinh thành công." });
        }

        public class UpdateMemberDto
        {
            public string FullName { get; set; } = string.Empty;
            public string? DharmaName { get; set; }
            public string PhoneNumber { get; set; } = string.Empty;
            public string? EmergencyPhone { get; set; }
            public string IdentityCard { get; set; } = string.Empty;
            public string? Gender { get; set; }
            public int? BirthYear { get; set; }
        }

        private async Task<bool> HasPermissionAsync(string action)
        {
            if (User.IsInRole("Admin") || User.IsInRole("admin")) return true;

            var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            {
                return false;
            }

            var query = _context.UserPermissions
                .Include(up => up.Permission)
                .Where(up => up.UserId == userId && up.Permission.Name == "ManageEvents");

            return action switch
            {
                "create" => await query.AnyAsync(up => up.CanCreate),
                "read" => await query.AnyAsync(up => up.CanRead),
                "update" => await query.AnyAsync(up => up.CanUpdate),
                "delete" => await query.AnyAsync(up => up.CanDelete),
                _ => false
            };
        }

        // Public view registrations for members checking STT
        [HttpGet("retreats/{retreatId}/registrations/public")]
        public async Task<ActionResult> GetPublicRegistrations(Guid retreatId)
        {
            var retreatExists = await _context.Retreats.AnyAsync(r => r.Id == retreatId);
            if (!retreatExists) return NotFound(new { message = "Không tìm thấy khóa tu." });

            var registrations = await _context.RetreatRegistrations
                .Include(rr => rr.Member)
                .Where(rr => rr.RetreatId == retreatId && rr.Status != "Cancelled")
                .Select(rr => new {
                    rr.Id,
                    rr.RegistrationNumber,
                    FullName = rr.Member.FullName,
                    DharmaName = rr.Member.DharmaName
                })
                .ToListAsync();

            return Ok(registrations);
        }

        // Public lookup by CCCD — returns all active retreat registrations for a member
        [HttpPost("lookup")]
        public async Task<ActionResult> LookupByIdentityCard([FromBody] LookupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.IdentityCard))
                return BadRequest(new { message = "Vui lòng nhập số CCCD." });

            var member = await _context.Members
                .FirstOrDefaultAsync(m => m.IdentityCard == dto.IdentityCard);

            if (member == null)
                return NotFound(new { message = "Không tìm thấy tu sinh với số CCCD này." });

            var registrations = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Where(rr => rr.MemberId == member.Id && rr.Retreat.IsActive)
                .OrderByDescending(rr => rr.RegistrationTime)
                .Select(rr => new {
                    rr.Id,
                    rr.RegistrationNumber,
                    rr.Status,
                    rr.PickupPoint,
                    rr.BorrowAoTrang,
                    rr.RegistrationTime,
                    Retreat = new {
                        rr.Retreat.Id,
                        rr.Retreat.Title,
                        rr.Retreat.Location,
                        rr.Retreat.StartDate,
                        rr.Retreat.EndDate,
                        rr.Retreat.DepartureTime,
                        rr.Retreat.Cost,
                        rr.Retreat.RetreatCode
                    },
                    Member = new {
                        member.FullName,
                        member.DharmaName,
                        member.PhoneNumber
                    }
                })
                .ToListAsync();

            return Ok(registrations);
        }

        // Public get single registration details by ID
        [HttpGet("{id}")]
        public async Task<ActionResult> GetById(Guid id)
        {
            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null)
                return NotFound(new { message = "Không tìm thấy thông tin đăng ký." });

            return Ok(registration);
        }

        // Public member self-update status (toggle attending / not attending)
        [HttpPut("registrations/{id}/member-status")]
        public async Task<IActionResult> MemberUpdateStatus(Guid id, [FromBody] MemberUpdateStatusDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.IdentityCard))
                return BadRequest(new { message = "Vui lòng cung cấp số CCCD để xác thực." });

            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Member)
                .Include(rr => rr.Retreat)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null)
                return NotFound(new { message = "Không tìm thấy đăng ký." });

            if (registration.Member.IdentityCard != dto.IdentityCard)
                return Forbid();

            // Members can toggle attendance:
            // - Free retreat: ConfirmedAttending / ConfirmedNotAttending
            // - Paid retreat: ConfirmedAttending / ConfirmedNotAttendingNotRefunded
            var allowedStatuses = new[] { 
                "ConfirmedAttending", 
                "ConfirmedNotAttending", 
                "ConfirmedNotAttendingNotRefunded" 
            };
            if (!allowedStatuses.Contains(dto.Status))
                return BadRequest(new { message = "Trạng thái không hợp lệ." });

            // Normalize status based on retreat cost
            var isPaidRetreat = registration.Retreat != null && registration.Retreat.Cost > 0;
            var targetStatus = dto.Status;
            if (dto.Status == "ConfirmedNotAttending" && isPaidRetreat)
            {
                targetStatus = "ConfirmedNotAttendingNotRefunded";
            }
            else if (dto.Status == "ConfirmedNotAttendingNotRefunded" && !isPaidRetreat)
            {
                targetStatus = "ConfirmedNotAttending";
            }

            var oldStatus = registration.Status;
            registration.Status = targetStatus;

            // Audit Log
            EnsureAuditLogsTableCreated();
            var memberName = registration.Member?.FullName ?? "Tu sinh";
            var memberCccd = registration.Member?.IdentityCard ?? "";
            var retreatTitle = registration.Retreat?.Title ?? "Khóa tu";

            var auditLog = new AuditLog
            {
                UserId = null,
                UserName = memberName,
                UserFullName = memberName,
                Action = "MEMBER_UPDATE_STATUS",
                EntityName = "RetreatRegistration",
                EntityId = registration.Id.ToString(),
                Description = $"Tu sinh '{memberName}' (CCCD: {memberCccd}) tự xác nhận đổi trạng thái tham gia Khóa tu '{retreatTitle}' từ '{oldStatus}' sang '{dto.Status}'",
                OldValue = oldStatus,
                NewValue = dto.Status,
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Admin view registrations for a specific retreat
        [Authorize]
        [HttpGet("retreats/{retreatId}/registrations")]
        public async Task<ActionResult<IEnumerable<RetreatRegistration>>> GetRegistrations(Guid retreatId)
        {
            if (!await HasPermissionAsync("read"))
            {
                return Forbid();
            }

            var retreatExists = await _context.Retreats.AnyAsync(r => r.Id == retreatId);
            if (!retreatExists) return NotFound(new { message = "Không tìm thấy khóa tu." });

            return await _context.RetreatRegistrations
                .Include(rr => rr.Member)
                .Where(rr => rr.RetreatId == retreatId)
                .OrderByDescending(rr => rr.RegistrationTime)
                .ToListAsync();
        }

        private void EnsureAuditLogsTableCreated()
        {
            try
            {
                _context.Database.ExecuteSqlRaw(@"
                    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AuditLogs')
                    BEGIN
                        CREATE TABLE [dbo].[AuditLogs] (
                            [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                            [UserId] uniqueidentifier NULL,
                            [UserName] nvarchar(max) NOT NULL DEFAULT '',
                            [UserFullName] nvarchar(max) NOT NULL DEFAULT '',
                            [Action] nvarchar(max) NOT NULL DEFAULT '',
                            [EntityName] nvarchar(max) NOT NULL DEFAULT '',
                            [EntityId] nvarchar(max) NOT NULL DEFAULT '',
                            [Description] nvarchar(max) NOT NULL DEFAULT '',
                            [OldValue] nvarchar(max) NULL,
                            [NewValue] nvarchar(max) NULL,
                            [IpAddress] nvarchar(max) NULL,
                            [Timestamp] datetime2 NOT NULL DEFAULT DATEADD(HOUR, 7, GETUTCDATE())
                        );
                    END
                ");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[AuditLogs Table Error] {ex.GetType().Name}: {ex.Message}");
            }
        }

        // Admin update status of registration
        [Authorize]
        [HttpPut("registrations/{id}/status")]
        public async Task<IActionResult> UpdateRegistrationStatus(Guid id, [FromBody] UpdateStatusDto dto)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            var oldStatus = registration.Status;
            registration.Status = dto.Status;

            // Update Retreat's RegisteredCount if changing Cancelled state
            if (oldStatus != dto.Status)
            {
                await _context.SaveChangesAsync();

                var activeRegistrationsCount = await _context.RetreatRegistrations
                    .CountAsync(rr => rr.RetreatId == registration.RetreatId && rr.Status != "Cancelled");
                
                registration.Retreat.RegisteredCount = activeRegistrationsCount;

                // Log Audit Trail
                Guid? currentUserId = null;
                string currentUsername = "Admin";
                string currentUserFullName = "Ban Quản Trị";

                var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                               ?? User.FindFirst("sub")?.Value;

                if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
                {
                    currentUserId = parsedUserId;
                    var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                    if (dbUser != null)
                    {
                        currentUsername = dbUser.Username;
                        currentUserFullName = dbUser.FullName;
                    }
                }

                var memberName = registration.Member?.FullName ?? "Tu sinh";
                var memberCccd = registration.Member?.IdentityCard ?? "";
                var retreatTitle = registration.Retreat?.Title ?? "Khóa tu";

                var auditLog = new AuditLog
                {
                    UserId = currentUserId,
                    UserName = currentUsername,
                    UserFullName = currentUserFullName,
                    Action = "UPDATE_REGISTRATION_STATUS",
                    EntityName = "RetreatRegistration",
                    EntityId = registration.Id.ToString(),
                    Description = $"Cập nhật trạng thái tu sinh '{memberName}' (STT #{registration.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}' từ '{oldStatus}' sang '{dto.Status}'",
                    OldValue = oldStatus,
                    NewValue = dto.Status,
                    IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                    Timestamp = DateTimeHelper.VietnamNow
                };

                _context.AuditLogs.Add(auditLog);
                await SyncCashTransactionForRegistrationAsync(registration, oldStatus, dto.Status, currentUserFullName);
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Admin update registration details (member info & registration options)
        [Authorize]
        [HttpPut("registrations/{id}")]
        public async Task<IActionResult> UpdateRegistrationDetails(Guid id, [FromBody] UpdateRetreatRegistrationDto dto)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var reg = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (reg == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            var oldStatus = reg.Status;

            // Update registration fields
            if (!string.IsNullOrWhiteSpace(dto.PickupPoint)) reg.PickupPoint = dto.PickupPoint.Trim();
            reg.BorrowAoTrang = dto.BorrowAoTrang;
            reg.Notes = dto.Notes;
            if (!string.IsNullOrEmpty(dto.Status)) reg.Status = dto.Status;

            // Update linked member fields
            if (reg.Member != null)
            {
                if (!string.IsNullOrWhiteSpace(dto.FullName)) reg.Member.FullName = dto.FullName.Trim();
                reg.Member.DharmaName = dto.DharmaName;
                if (!string.IsNullOrWhiteSpace(dto.PhoneNumber)) reg.Member.PhoneNumber = dto.PhoneNumber.Trim();
                reg.Member.EmergencyPhone = dto.EmergencyPhone?.Trim();
                if (!string.IsNullOrWhiteSpace(dto.IdentityCard)) reg.Member.IdentityCard = dto.IdentityCard.Trim();
                if (!string.IsNullOrWhiteSpace(dto.Gender)) reg.Member.Gender = dto.Gender.Trim();
                if (dto.BirthYear.HasValue) reg.Member.BirthYear = dto.BirthYear.Value;
            }

            // Audit Log
            Guid? currentUserId = null;
            string currentUsername = "Admin";
            string currentUserFullName = "Ban Quản Trị";

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                           ?? User.FindFirst("sub")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                currentUserId = parsedUserId;
                var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                if (dbUser != null)
                {
                    currentUsername = dbUser.Username;
                    currentUserFullName = dbUser.FullName;
                }
            }

            var memberName = reg.Member?.FullName ?? "Tu sinh";
            var memberCccd = reg.Member?.IdentityCard ?? "";
            var retreatTitle = reg.Retreat?.Title ?? "Khóa tu";

            var auditLog = new AuditLog
            {
                UserId = currentUserId,
                UserName = currentUsername,
                UserFullName = currentUserFullName,
                Action = oldStatus != reg.Status ? "UPDATE_REGISTRATION_STATUS" : "UPDATE_REGISTRATION_DETAILS",
                EntityName = "RetreatRegistration",
                EntityId = reg.Id.ToString(),
                Description = oldStatus != reg.Status
                    ? $"Cập nhật trạng thái tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}' từ '{oldStatus}' sang '{reg.Status}'"
                    : $"Cập nhật thông tin chi tiết của tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'",
                OldValue = oldStatus,
                NewValue = reg.Status,
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();

            // Update Retreat's RegisteredCount if changing status
            if (!string.IsNullOrEmpty(dto.Status) && oldStatus != dto.Status)
            {
                var activeRegistrationsCount = await _context.RetreatRegistrations
                    .CountAsync(rr => rr.RetreatId == reg.RetreatId && rr.Status != "Cancelled");
                reg.Retreat.RegisteredCount = activeRegistrationsCount;
                await _context.SaveChangesAsync();
            }
            return Ok(reg);
        }

        // Admin delete registration
        [Authorize]
        [HttpDelete("registrations/{id}")]
        public async Task<IActionResult> DeleteRegistration(Guid id)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("delete"))
            {
                return Forbid();
            }

            var registration = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (registration == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            // Log Audit Trail before deletion
            Guid? currentUserId = null;
            string currentUsername = "Admin";
            string currentUserFullName = "Ban Quản Trị";

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                           ?? User.FindFirst("sub")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                currentUserId = parsedUserId;
                var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                if (dbUser != null)
                {
                    currentUsername = dbUser.Username;
                    currentUserFullName = dbUser.FullName;
                }
            }

            var memberName = registration.Member?.FullName ?? "Tu sinh";
            var memberCccd = registration.Member?.IdentityCard ?? "";
            var retreatTitle = registration.Retreat?.Title ?? "Khóa tu";

            var auditLog = new AuditLog
            {
                UserId = currentUserId,
                UserName = currentUsername,
                UserFullName = currentUserFullName,
                Action = "DELETE_REGISTRATION",
                EntityName = "RetreatRegistration",
                EntityId = registration.Id.ToString(),
                Description = $"Xóa bản đăng ký của tu sinh '{memberName}' (STT #{registration.RegistrationNumber}, CCCD: {memberCccd}) khỏi Khóa tu '{retreatTitle}'",
                OldValue = registration.Status,
                NewValue = "Deleted",
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            _context.RetreatRegistrations.Remove(registration);
            await _context.SaveChangesAsync();

            // Recalculate registered count
            var activeRegistrationsCount = await _context.RetreatRegistrations
                .CountAsync(rr => rr.RetreatId == registration.RetreatId && rr.Status != "Cancelled");
            registration.Retreat.RegisteredCount = activeRegistrationsCount;
            
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Admin check-in registration
        [Authorize]
        [HttpPut("registrations/{id}/checkin")]
        public async Task<IActionResult> CheckInRegistration(Guid id, [FromBody] CheckInDto dto)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var reg = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (reg == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            var oldCheckInStatus = reg.CheckInStatus;
            var targetStatus = dto.Status ?? "CheckedIn";

            reg.CheckInStatus = targetStatus;
            reg.CheckInTime = (targetStatus == "NotCheckedIn" || targetStatus == "Cancelled") ? null : DateTimeHelper.VietnamNow;

            // Log Audit Trail
            Guid? currentUserId = null;
            string currentUsername = "Admin";
            string currentUserFullName = "Ban Quản Trị";

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                           ?? User.FindFirst("sub")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                currentUserId = parsedUserId;
                var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                if (dbUser != null)
                {
                    currentUsername = dbUser.Username;
                    currentUserFullName = dbUser.FullName;
                }
            }

            var memberName = reg.Member?.FullName ?? "Tu sinh";
            var memberCccd = reg.Member?.IdentityCard ?? "";
            var retreatTitle = reg.Retreat?.Title ?? "Khóa tu";

            var auditLog = new AuditLog
            {
                UserId = currentUserId,
                UserName = currentUsername,
                UserFullName = currentUserFullName,
                Action = targetStatus == "CheckedIn" ? "CHECKIN_REGISTRATION" : "CANCEL_CHECKIN",
                EntityName = "RetreatRegistration",
                EntityId = reg.Id.ToString(),
                Description = targetStatus == "CheckedIn"
                    ? $"Xác nhận Check-in cho tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'"
                    : $"Hủy Check-in cho tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'",
                OldValue = oldCheckInStatus ?? "NotCheckedIn",
                NewValue = targetStatus,
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();

            return Ok(reg);
        }

        // Admin borrow/return Áo Tràng
        [Authorize]
        [HttpPut("registrations/{id}/aotrang")]
        public async Task<IActionResult> BorrowReturnAoTrang(Guid id, [FromBody] AoTrangDto dto)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var reg = await _context.RetreatRegistrations
                .Include(rr => rr.Retreat)
                .Include(rr => rr.Member)
                .FirstOrDefaultAsync(rr => rr.Id == id);

            if (reg == null) return NotFound(new { message = "Không tìm thấy bản đăng ký." });

            var oldAoTrangStatus = reg.AoTrangStatus;
            var targetStatus = dto.Status; // "Borrowed", "Returned", "NotBorrowed"

            if (targetStatus == "Borrowed")
            {
                reg.AoTrangStatus = "Borrowed";
                reg.BorrowAoTrangTime = DateTimeHelper.VietnamNow;
            }
            else if (targetStatus == "Returned")
            {
                reg.AoTrangStatus = "Returned";
                reg.ReturnAoTrangTime = DateTimeHelper.VietnamNow;
            }
            else
            {
                reg.AoTrangStatus = null;
                reg.BorrowAoTrangTime = null;
                reg.ReturnAoTrangTime = null;
            }

            // Log Audit Trail
            Guid? currentUserId = null;
            string currentUsername = "Admin";
            string currentUserFullName = "Ban Quản Trị";

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                           ?? User.FindFirst("sub")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                currentUserId = parsedUserId;
                var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                if (dbUser != null)
                {
                    currentUsername = dbUser.Username;
                    currentUserFullName = dbUser.FullName;
                }
            }

            var memberName = reg.Member?.FullName ?? "Tu sinh";
            var memberCccd = reg.Member?.IdentityCard ?? "";
            var retreatTitle = reg.Retreat?.Title ?? "Khóa tu";

            string actionName = targetStatus == "Borrowed" ? "BORROW_AOTRANG" : (targetStatus == "Returned" ? "RETURN_AOTRANG" : "RESET_AOTRANG");
            string actionDesc = targetStatus == "Borrowed"
                ? $"Xác nhận mượn Áo Tràng cho tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'"
                : (targetStatus == "Returned"
                    ? $"Xác nhận trả Áo Tràng cho tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'"
                    : $"Hủy trạng thái mượn Áo Tràng cho tu sinh '{memberName}' (STT #{reg.RegistrationNumber}, CCCD: {memberCccd}) ở Khóa tu '{retreatTitle}'");

            var auditLog = new AuditLog
            {
                UserId = currentUserId,
                UserName = currentUsername,
                UserFullName = currentUserFullName,
                Action = actionName,
                EntityName = "RetreatRegistration",
                EntityId = reg.Id.ToString(),
                Description = actionDesc,
                OldValue = oldAoTrangStatus ?? "NotBorrowed",
                NewValue = targetStatus ?? "NotBorrowed",
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();

            return Ok(reg);
        }

        // Admin save assigned family groups for a retreat
        [Authorize]
        [HttpPut("retreats/{retreatId}/groups")]
        public async Task<IActionResult> SaveRetreatGroups(Guid retreatId, [FromBody] List<GroupAssignmentDto> assignments)
        {
            EnsureAuditLogsTableCreated();
            if (!await HasPermissionAsync("update"))
            {
                return Forbid();
            }

            var retreat = await _context.Retreats.FirstOrDefaultAsync(r => r.Id == retreatId);
            if (retreat == null) return NotFound(new { message = "Không tìm thấy khóa tu." });

            var registrations = await _context.RetreatRegistrations
                .Where(rr => rr.RetreatId == retreatId)
                .ToListAsync();

            var assignmentDict = assignments.ToDictionary(a => a.RegistrationId);

            foreach (var reg in registrations)
            {
                if (assignmentDict.TryGetValue(reg.Id, out var item))
                {
                    reg.FamilyGroupNumber = item.GroupNumber;
                    reg.FamilyGroupName = item.GroupName;
                }
            }

            // Log Audit Trail
            Guid? currentUserId = null;
            string currentUsername = "Admin";
            string currentUserFullName = "Ban Quản Trị";

            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value 
                           ?? User.FindFirst("sub")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var parsedUserId))
            {
                currentUserId = parsedUserId;
                var dbUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == parsedUserId);
                if (dbUser != null)
                {
                    currentUsername = dbUser.Username;
                    currentUserFullName = dbUser.FullName;
                }
            }

            var auditLog = new AuditLog
            {
                UserId = currentUserId,
                UserName = currentUsername,
                UserFullName = currentUserFullName,
                Action = "ASSIGN_RETREAT_GROUPS",
                EntityName = "Retreat",
                EntityId = retreatId.ToString(),
                Description = $"Lưu kết quả chia {assignments.Select(a => a.GroupNumber).Distinct().Count()} Gia đình cho {assignments.Count} tu sinh tham gia Khóa tu '{retreat.Title}'",
                OldValue = "Unassigned",
                NewValue = "Grouped",
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                Timestamp = DateTimeHelper.VietnamNow
            };

            _context.AuditLogs.Add(auditLog);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Lưu danh sách gia đình thành công!" });
        }

        private async Task SyncCashTransactionForRegistrationAsync(RetreatRegistration registration, string oldStatus, string newStatus, string operatorName)
        {
            try
            {
                if (registration.Retreat == null || registration.Retreat.Cost <= 0) return;
                var cost = (decimal)registration.Retreat.Cost;
                var payerName = registration.Member?.FullName ?? "Tu sinh";
                var dharmaName = !string.IsNullOrEmpty(registration.Member?.DharmaName) ? $" ({registration.Member.DharmaName})" : "";
                var retreatTitle = registration.Retreat.Title ?? "Khóa tu học";
                var txDate = DateTime.UtcNow;
                var dateStr = txDate.ToString("yyyyMMdd");
                var startOfDay = txDate.Date;
                var endOfDay = startOfDay.AddDays(1).AddTicks(-1);

                // 1. If transitioning to Paid: create Income transaction if not exists
                if (newStatus == "PaidRegistered" || newStatus == "ConfirmedAttending")
                {
                    var exists = await _context.CashTransactions.AnyAsync(t => t.RetreatRegistrationId == registration.Id && t.Type == "Income");
                    if (!exists)
                    {
                        var countToday = await _context.CashTransactions.CountAsync(t => t.Type == "Income" && t.TransactionDate >= startOfDay && t.TransactionDate <= endOfDay);
                        var code = $"PT-{dateStr}-{(countToday + 1):D3}";

                        _context.CashTransactions.Add(new CashTransaction
                        {
                            Id = Guid.NewGuid(),
                            TransactionCode = code,
                            Type = "Income",
                            Category = "Học phí khóa tu",
                            Amount = cost,
                            TransactionDate = txDate,
                            PaymentMethod = "BankTransfer",
                            Source = "RetreatRegistration",
                            RetreatId = registration.RetreatId,
                            RetreatRegistrationId = registration.Id,
                            PayerOrReceiver = $"{payerName}{dharmaName}",
                            PhoneNumber = registration.Member?.PhoneNumber,
                            Description = $"Thu tiền đăng ký khóa tu: {retreatTitle} - Tu sinh #{registration.RegistrationNumber} {payerName}",
                            Notes = $"Tự động ghi nhận khi cập nhật trạng thái ({newStatus}) bởi {operatorName}",
                            CreatedByUserName = operatorName,
                            CreatedAt = txDate
                        });
                    }
                }
                // 2. If transitioning to Refunded: create Expense transaction if not exists
                else if (newStatus == "ConfirmedNotAttendingRefunded")
                {
                    var exists = await _context.CashTransactions.AnyAsync(t => t.RetreatRegistrationId == registration.Id && t.Type == "Expense" && t.Category == "Hoàn phí tu sinh không tham gia");
                    if (!exists)
                    {
                        var countToday = await _context.CashTransactions.CountAsync(t => t.Type == "Expense" && t.TransactionDate >= startOfDay && t.TransactionDate <= endOfDay);
                        var code = $"PC-{dateStr}-{(countToday + 1):D3}";

                        _context.CashTransactions.Add(new CashTransaction
                        {
                            Id = Guid.NewGuid(),
                            TransactionCode = code,
                            Type = "Expense",
                            Category = "Hoàn phí tu sinh không tham gia",
                            Amount = cost,
                            TransactionDate = txDate,
                            PaymentMethod = "BankTransfer",
                            Source = "RetreatRegistration",
                            RetreatId = registration.RetreatId,
                            RetreatRegistrationId = registration.Id,
                            PayerOrReceiver = $"{payerName}{dharmaName}",
                            PhoneNumber = registration.Member?.PhoneNumber,
                            Description = $"Hoàn tiền không tham gia khóa tu: {retreatTitle} - Tu sinh #{registration.RegistrationNumber} {payerName}",
                            Notes = $"Tự động ghi nhận khi xác nhận hoàn tiền bởi {operatorName}",
                            CreatedByUserName = operatorName,
                            CreatedAt = txDate
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SyncCashTransaction Warning] {ex.Message}");
            }
        }
    }

    public class RegisterRetreatDto
    {
        public string FullName { get; set; } = null!;
        public string? DharmaName { get; set; }
        public string PhoneNumber { get; set; } = null!;
        public string? EmergencyPhone { get; set; }
        public string IdentityCard { get; set; } = null!;
        public string Gender { get; set; } = "Nam";
        public int BirthYear { get; set; }
        public bool BorrowAoTrang { get; set; }
        public Guid? ReferralRegistrationId { get; set; }
        public string PickupPoint { get; set; } = null!;
        public string? Notes { get; set; }
    }

    public class CheckInDto
    {
        public string? Status { get; set; } = "CheckedIn"; // CheckedIn, NotCheckedIn
    }

    public class GroupAssignmentDto
    {
        public Guid RegistrationId { get; set; }
        public int GroupNumber { get; set; }
        public string? GroupName { get; set; }
    }

    public class AoTrangDto
    {
        public string? Status { get; set; } // Borrowed, Returned, NotBorrowed
    }

    public class UpdateStatusDto
    {
        // Free retreat: PendingConfirmation, ConfirmedAttending, ConfirmedNotAttending
        // Paid retreat: Registered, PaidRegistered, ConfirmedAttending, ConfirmedNotAttendingNotRefunded, ConfirmedNotAttendingRefunded
        public string Status { get; set; } = null!;
    }

    public class LookupDto
    {
        public string IdentityCard { get; set; } = null!;
    }

    public class MemberUpdateStatusDto
    {
        public string IdentityCard { get; set; } = null!;
        public string Status { get; set; } = null!;
    }

    public class UpdateRetreatRegistrationDto
    {
        public string FullName { get; set; } = string.Empty;
        public string? DharmaName { get; set; }
        public string PhoneNumber { get; set; } = string.Empty;
        public string? EmergencyPhone { get; set; }
        public string? IdentityCard { get; set; }
        public string? Gender { get; set; }
        public int? BirthYear { get; set; }

        public string PickupPoint { get; set; } = string.Empty;
        public bool BorrowAoTrang { get; set; }
        public string? Notes { get; set; }
        public string? Status { get; set; }
    }
}
