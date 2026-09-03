using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DashboardController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetDashboardStats()
        {
            // 1. Overall counts
            var totalRetreats = await _context.Retreats.CountAsync();
            var activeRetreatsCount = await _context.Retreats.CountAsync(r => r.IsActive);
            var totalRegistrations = await _context.RetreatRegistrations.CountAsync(rr => rr.Status != "Cancelled");
            var totalMembers = await _context.Members.CountAsync();
            var totalUsers = await _context.Users.CountAsync();
            var totalContents = await _context.Contents.CountAsync();
            var totalDynamicForms = await _context.DynamicForms.CountAsync();
            var totalFormSubmissions = await _context.DynamicFormSubmissions.CountAsync();
            var totalEvents = await _context.Events.CountAsync();

            // 2. Status distribution across all active registrations
            var confirmedAttending = await _context.RetreatRegistrations.CountAsync(rr => rr.Status == "ConfirmedAttending");
            var paidRegistered = await _context.RetreatRegistrations.CountAsync(rr => rr.Status == "PaidRegistered");
            var pendingConfirmation = await _context.RetreatRegistrations.CountAsync(rr => rr.Status == "PendingConfirmation");
            var unpaidRegistered = await _context.RetreatRegistrations.CountAsync(rr => rr.Status == "Registered");
            var confirmedNotAttending = await _context.RetreatRegistrations.CountAsync(rr =>
                rr.Status == "ConfirmedNotAttending" ||
                rr.Status == "ConfirmedNotAttendingNotRefunded" ||
                rr.Status == "ConfirmedNotAttendingRefunded");
            var cancelled = await _context.RetreatRegistrations.CountAsync(rr => rr.Status == "Cancelled");

            var checkedInCount = await _context.RetreatRegistrations.CountAsync(rr => rr.CheckInStatus == "CheckedIn");
            var borrowAoTrangCount = await _context.RetreatRegistrations.CountAsync(rr => rr.BorrowAoTrang && rr.Status != "Cancelled");
            var returnedAoTrangCount = await _context.RetreatRegistrations.CountAsync(rr => rr.AoTrangStatus == "Returned");

            // Estimated revenue from paid registrations
            decimal totalEstimatedRevenue = 0;
            try
            {
                totalEstimatedRevenue = await _context.RetreatRegistrations
                    .Where(rr => (rr.Status == "PaidRegistered" || rr.Status == "ConfirmedAttending") && rr.Retreat.Cost > 0)
                    .SumAsync(rr => (decimal)rr.Retreat.Cost);
            }
            catch
            {
                totalEstimatedRevenue = 0;
            }

            // 3. Current active retreat focus (upcoming or ongoing retreats, regardless of registration link status)
            var nowUtc = DateTime.UtcNow;
            var activeRetreat = await _context.Retreats
                .Where(r => r.EndDate >= nowUtc.Date.AddDays(-1))
                .OrderBy(r => r.StartDate)
                .FirstOrDefaultAsync();

            if (activeRetreat == null)
            {
                activeRetreat = await _context.Retreats
                    .OrderByDescending(r => r.StartDate)
                    .FirstOrDefaultAsync();
            }

            object? activeRetreatData = null;
            if (activeRetreat != null)
            {
                var retreatRegs = await _context.RetreatRegistrations
                    .Where(rr => rr.RetreatId == activeRetreat.Id && rr.Status != "Cancelled")
                    .ToListAsync();

                activeRetreatData = new
                {
                    activeRetreat.Id,
                    activeRetreat.Title,
                    activeRetreat.StartDate,
                    activeRetreat.EndDate,
                    activeRetreat.Location,
                    activeRetreat.Quantity,
                    activeRetreat.Cost,
                    activeRetreat.IsActive,
                    activeRetreat.PosterUrl,
                    RegisteredCount = retreatRegs.Count,
                    ConfirmedCount = retreatRegs.Count(r => r.Status == "ConfirmedAttending"),
                    PaidCount = retreatRegs.Count(r => r.Status == "PaidRegistered" || r.Status == "ConfirmedAttending"),
                    CheckedInCount = retreatRegs.Count(r => r.CheckInStatus == "CheckedIn"),
                    BorrowAoTrangCount = retreatRegs.Count(r => r.BorrowAoTrang),
                    UnpaidCount = retreatRegs.Count(r => r.Status == "Registered" || r.Status == "PendingConfirmation")
                };
            }

            // 4. Recent registrations
            var recentRegistrations = await _context.RetreatRegistrations
                .Include(rr => rr.Member)
                .Include(rr => rr.Retreat)
                .OrderByDescending(rr => rr.RegistrationTime)
                .Take(8)
                .Select(rr => new
                {
                    rr.Id,
                    rr.RegistrationNumber,
                    FullName = rr.Member.FullName,
                    DharmaName = rr.Member.DharmaName,
                    PhoneNumber = rr.Member.PhoneNumber,
                    Gender = rr.Member.Gender,
                    RetreatTitle = rr.Retreat.Title,
                    RetreatId = rr.RetreatId,
                    rr.Status,
                    rr.BorrowAoTrang,
                    rr.CheckInStatus,
                    rr.PickupPoint,
                    rr.RegistrationTime
                })
                .ToListAsync();

            // 5. Upcoming events
            var upcomingEvents = await _context.Events
                .OrderByDescending(e => e.Date)
                .Take(5)
                .Select(e => new
                {
                    e.Id,
                    e.Title,
                    e.Date,
                    e.Location,
                    Thumbnail = e.Thumbnail,
                    e.Url,
                    e.AttendingCount,
                    e.InterestedCount
                })
                .ToListAsync();

            // 6. Recent Audit Logs
            var recentAuditLogs = new List<object>();
            try
            {
                var logs = await _context.AuditLogs
                    .OrderByDescending(a => a.Timestamp)
                    .Take(6)
                    .Select(a => new
                    {
                        a.Id,
                        a.UserFullName,
                        a.Action,
                        a.EntityName,
                        a.Description,
                        a.Timestamp
                    })
                    .ToListAsync();
                recentAuditLogs.AddRange(logs);
            }
            catch
            {
                // In case table not initialized yet
            }

            // 7. Monthly registration counts (last 6 months)
            var monthlyRegistrations = new List<object>();
            var now = DateTime.UtcNow.AddHours(7);
            for (int i = 5; i >= 0; i--)
            {
                var monthDate = now.AddMonths(-i);
                var year = monthDate.Year;
                var month = monthDate.Month;

                var count = await _context.RetreatRegistrations.CountAsync(rr =>
                    rr.RegistrationTime.Year == year &&
                    rr.RegistrationTime.Month == month &&
                    rr.Status != "Cancelled");

                monthlyRegistrations.Add(new
                {
                    month = $"T{month}",
                    year,
                    count
                });
            }

            return Ok(new
            {
                metrics = new
                {
                    totalRetreats,
                    activeRetreatsCount,
                    totalRegistrations,
                    totalMembers,
                    totalUsers,
                    totalContents,
                    totalDynamicForms,
                    totalFormSubmissions,
                    totalEvents,
                    totalEstimatedRevenue,
                    statusCounts = new
                    {
                        confirmedAttending,
                        paidRegistered,
                        pendingConfirmation,
                        unpaidRegistered,
                        confirmedNotAttending,
                        cancelled,
                        checkedInCount,
                        borrowAoTrangCount,
                        returnedAoTrangCount
                    }
                },
                activeRetreat = activeRetreatData,
                recentRegistrations,
                upcomingEvents,
                recentAuditLogs,
                monthlyRegistrations
            });
        }
    }
}
