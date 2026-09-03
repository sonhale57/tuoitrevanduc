using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using TuoitreVanDuc.Api.Helpers;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AuditLogsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AuditLogsController(ApplicationDbContext context)
        {
            _context = context;
        }

        private void EnsureTableCreated()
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

        // GET: api/auditLogs?search=&actionType=&limit=50&offset=0
        [HttpGet]
        public async Task<IActionResult> GetAuditLogs(
            [FromQuery] string? search,
            [FromQuery] string? actionType,
            [FromQuery] int limit = 50,
            [FromQuery] int offset = 0)
        {
            EnsureTableCreated();
            var query = _context.AuditLogs.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(l =>
                    l.UserFullName.ToLower().Contains(s) ||
                    l.UserName.ToLower().Contains(s) ||
                    l.Description.ToLower().Contains(s) ||
                    l.EntityId.ToLower().Contains(s));
            }

            if (!string.IsNullOrWhiteSpace(actionType))
            {
                query = query.Where(l => l.Action == actionType);
            }

            var totalCount = await query.CountAsync();

            var allLogs = await query
                .OrderByDescending(l => l.Timestamp)
                .Take(offset + limit)
                .ToListAsync();

            var logs = allLogs.Skip(offset).ToList();

            return Ok(new
            {
                totalCount,
                items = logs
            });
        }
    }
}
