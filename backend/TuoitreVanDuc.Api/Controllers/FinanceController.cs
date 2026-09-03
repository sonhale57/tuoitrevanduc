using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class FinanceController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public FinanceController(ApplicationDbContext context)
        {
            _context = context;
        }

        private async Task<bool> HasPermissionAsync(string action)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !Guid.TryParse(userIdStr, out var userId))
                return false;

            var user = await _context.Users
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .Include(u => u.UserPermissions)
                    .ThenInclude(up => up.Permission)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null || !user.IsActive) return false;

            // Admin role bypass
            if (user.UserRoles.Any(ur => ur.Role.Name == "Admin")) return true;

            var perm = user.UserPermissions.FirstOrDefault(up => up.Permission.Name == "ManageFinance");
            if (perm == null) return false;

            return action.ToLower() switch
            {
                "read" => perm.CanRead,
                "create" => perm.CanCreate,
                "update" => perm.CanUpdate,
                "delete" => perm.CanDelete,
                _ => false
            };
        }

        private (Guid? userId, string username, string fullName) GetCurrentUserInfo()
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
            if (Guid.TryParse(userIdStr, out var uid))
            {
                var user = _context.Users.FirstOrDefault(u => u.Id == uid);
                if (user != null)
                {
                    return (uid, user.Username, user.FullName);
                }
            }
            return (null, "Admin", "Ban Quản Trị");
        }

        // GET: api/finance/transactions
        [HttpGet("transactions")]
        public async Task<IActionResult> GetTransactions(
            [FromQuery] string? type,
            [FromQuery] string? category,
            [FromQuery] string? paymentMethod,
            [FromQuery] string? source,
            [FromQuery] int? month,
            [FromQuery] int? year,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 25)
        {
            if (!await HasPermissionAsync("read"))
                return Forbid();

            var query = _context.CashTransactions
                .Include(ct => ct.Retreat)
                .AsQueryable();

            if (!string.IsNullOrEmpty(type))
            {
                query = query.Where(t => t.Type == type);
            }

            if (!string.IsNullOrEmpty(category))
            {
                query = query.Where(t => t.Category == category);
            }

            if (!string.IsNullOrEmpty(paymentMethod))
            {
                query = query.Where(t => t.PaymentMethod == paymentMethod);
            }

            if (!string.IsNullOrEmpty(source))
            {
                query = query.Where(t => t.Source == source);
            }

            if (startDate.HasValue)
            {
                query = query.Where(t => t.TransactionDate >= startDate.Value.Date);
            }

            if (endDate.HasValue)
            {
                var endDay = endDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(t => t.TransactionDate <= endDay);
            }
            else if (month.HasValue && year.HasValue)
            {
                var start = new DateTime(year.Value, month.Value, 1, 0, 0, 0, DateTimeKind.Utc);
                var end = start.AddMonths(1).AddTicks(-1);
                query = query.Where(t => t.TransactionDate >= start && t.TransactionDate <= end);
            }
            else if (year.HasValue)
            {
                var start = new DateTime(year.Value, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                var end = start.AddYears(1).AddTicks(-1);
                query = query.Where(t => t.TransactionDate >= start && t.TransactionDate <= end);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(t =>
                    t.TransactionCode.ToLower().Contains(s) ||
                    t.Description.ToLower().Contains(s) ||
                    t.PayerOrReceiver.ToLower().Contains(s) ||
                    (t.PhoneNumber != null && t.PhoneNumber.Contains(s)) ||
                    t.Category.ToLower().Contains(s));
            }

            var totalCount = await query.CountAsync();
            var totalIncome = await query.Where(t => t.Type == "Income").SumAsync(t => (decimal?)t.Amount) ?? 0;
            var totalExpense = await query.Where(t => t.Type == "Expense").SumAsync(t => (decimal?)t.Amount) ?? 0;

            var items = await query
                .OrderByDescending(t => t.TransactionDate)
                .ThenByDescending(t => t.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(t => new
                {
                    t.Id,
                    t.TransactionCode,
                    t.Type,
                    t.Category,
                    t.Amount,
                    t.TransactionDate,
                    t.PaymentMethod,
                    t.Source,
                    t.RetreatId,
                    RetreatTitle = t.Retreat != null ? t.Retreat.Title : null,
                    t.RetreatRegistrationId,
                    t.PayerOrReceiver,
                    t.PhoneNumber,
                    t.Description,
                    t.Notes,
                    t.AttachmentUrl,
                    t.CreatedByUserName,
                    t.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalCount,
                page,
                pageSize,
                totalIncome,
                totalExpense,
                items
            });
        }

        // GET: api/finance/fund-summary
        [HttpGet("fund-summary")]
        public async Task<IActionResult> GetFundSummary(
            [FromQuery] int? month,
            [FromQuery] int? year,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            if (!await HasPermissionAsync("read"))
                return Forbid();

            // 1. Initial balances from settings
            decimal initialCash = 0;
            decimal initialBank = 0;

            var initCashSetting = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialCash");
            if (initCashSetting != null && decimal.TryParse(initCashSetting.Value, out var cVal)) initialCash = cVal;

            var initBankSetting = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialBank");
            if (initBankSetting != null && decimal.TryParse(initBankSetting.Value, out var bVal)) initialBank = bVal;

            // Determine period bounds
            DateTime periodStart;
            DateTime periodEnd;
            var now = DateTime.UtcNow;

            if (startDate.HasValue && endDate.HasValue)
            {
                periodStart = startDate.Value.Date;
                periodEnd = endDate.Value.Date.AddDays(1).AddTicks(-1);
            }
            else
            {
                var targetYear = year ?? now.Year;
                var targetMonth = month ?? now.Month;
                periodStart = new DateTime(targetYear, targetMonth, 1, 0, 0, 0, DateTimeKind.Utc);
                periodEnd = periodStart.AddMonths(1).AddTicks(-1);
            }

            // 2. Opening balance: Transactions strictly BEFORE periodStart
            var openingIncomeCash = await _context.CashTransactions
                .Where(t => t.TransactionDate < periodStart && t.Type == "Income" && t.PaymentMethod == "Cash")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var openingExpenseCash = await _context.CashTransactions
                .Where(t => t.TransactionDate < periodStart && t.Type == "Expense" && t.PaymentMethod == "Cash")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var openingIncomeBank = await _context.CashTransactions
                .Where(t => t.TransactionDate < periodStart && t.Type == "Income" && t.PaymentMethod == "BankTransfer")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var openingExpenseBank = await _context.CashTransactions
                .Where(t => t.TransactionDate < periodStart && t.Type == "Expense" && t.PaymentMethod == "BankTransfer")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            decimal openingCash = initialCash + openingIncomeCash - openingExpenseCash;
            decimal openingBank = initialBank + openingIncomeBank - openingExpenseBank;
            decimal totalOpeningBalance = openingCash + openingBank;

            // 3. Period Income & Expense
            var periodIncomeCash = await _context.CashTransactions
                .Where(t => t.TransactionDate >= periodStart && t.TransactionDate <= periodEnd && t.Type == "Income" && t.PaymentMethod == "Cash")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var periodExpenseCash = await _context.CashTransactions
                .Where(t => t.TransactionDate >= periodStart && t.TransactionDate <= periodEnd && t.Type == "Expense" && t.PaymentMethod == "Cash")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var periodIncomeBank = await _context.CashTransactions
                .Where(t => t.TransactionDate >= periodStart && t.TransactionDate <= periodEnd && t.Type == "Income" && t.PaymentMethod == "BankTransfer")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            var periodExpenseBank = await _context.CashTransactions
                .Where(t => t.TransactionDate >= periodStart && t.TransactionDate <= periodEnd && t.Type == "Expense" && t.PaymentMethod == "BankTransfer")
                .SumAsync(t => (decimal?)t.Amount) ?? 0;

            decimal totalPeriodIncome = periodIncomeCash + periodIncomeBank;
            decimal totalPeriodExpense = periodExpenseCash + periodExpenseBank;

            // 4. Closing balance
            decimal closingCash = openingCash + periodIncomeCash - periodExpenseCash;
            decimal closingBank = openingBank + periodIncomeBank - periodExpenseBank;
            decimal totalClosingBalance = closingCash + closingBank;

            // 5. Monthly trend for the past 6-12 months
            var monthlyTrends = new List<object>();
            var cursorDate = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-5);

            for (int i = 0; i < 6; i++)
            {
                var mStart = cursorDate.AddMonths(i);
                var mEnd = mStart.AddMonths(1).AddTicks(-1);

                var mIncome = await _context.CashTransactions
                    .Where(t => t.TransactionDate >= mStart && t.TransactionDate <= mEnd && t.Type == "Income")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                var mExpense = await _context.CashTransactions
                    .Where(t => t.TransactionDate >= mStart && t.TransactionDate <= mEnd && t.Type == "Expense")
                    .SumAsync(t => (decimal?)t.Amount) ?? 0;

                monthlyTrends.Add(new
                {
                    month = $"T{mStart.Month}/{mStart.Year}",
                    monthNumber = mStart.Month,
                    yearNumber = mStart.Year,
                    income = mIncome,
                    expense = mExpense,
                    net = mIncome - mExpense
                });
            }

            return Ok(new
            {
                periodStart,
                periodEnd,
                openingBalance = new
                {
                    cash = openingCash,
                    bank = openingBank,
                    total = totalOpeningBalance
                },
                periodActivity = new
                {
                    incomeCash = periodIncomeCash,
                    incomeBank = periodIncomeBank,
                    totalIncome = totalPeriodIncome,
                    expenseCash = periodExpenseCash,
                    expenseBank = periodExpenseBank,
                    totalExpense = totalPeriodExpense,
                    netChange = totalPeriodIncome - totalPeriodExpense
                },
                closingBalance = new
                {
                    cash = closingCash,
                    bank = closingBank,
                    total = totalClosingBalance
                },
                monthlyTrends
            });
        }

        // POST: api/finance/transactions
        [HttpPost("transactions")]
        public async Task<IActionResult> CreateTransaction([FromBody] CreateCashTransactionDto dto)
        {
            if (!await HasPermissionAsync("create"))
                return Forbid();

            if (dto.Amount <= 0)
                return BadRequest(new { message = "Số tiền phải lớn hơn 0." });

            if (string.IsNullOrWhiteSpace(dto.Type) || (dto.Type != "Income" && dto.Type != "Expense"))
                return BadRequest(new { message = "Loại phiếu phải là Thu (Income) hoặc Chi (Expense)." });

            var (userId, username, userFullName) = GetCurrentUserInfo();

            // Auto-generate Transaction Code (e.g. PT-20260901-001 or PC-20260901-001)
            var txDate = dto.TransactionDate ?? DateTime.UtcNow;
            var prefix = dto.Type == "Income" ? "PT" : "PC";
            var dateStr = txDate.ToString("yyyyMMdd");
            var startOfDay = txDate.Date;
            var endOfDay = startOfDay.AddDays(1).AddTicks(-1);

            var countToday = await _context.CashTransactions
                .CountAsync(t => t.Type == dto.Type && t.TransactionDate >= startOfDay && t.TransactionDate <= endOfDay);

            var code = $"{prefix}-{dateStr}-{(countToday + 1):D3}";

            var transaction = new CashTransaction
            {
                Id = Guid.NewGuid(),
                TransactionCode = code,
                Type = dto.Type,
                Category = dto.Category?.Trim() ?? (dto.Type == "Income" ? "Thu khác" : "Chi khác"),
                Amount = dto.Amount,
                TransactionDate = txDate,
                PaymentMethod = dto.PaymentMethod == "Cash" ? "Cash" : "BankTransfer",
                Source = string.IsNullOrWhiteSpace(dto.Source) ? "Manual" : dto.Source,
                RetreatId = dto.RetreatId,
                RetreatRegistrationId = dto.RetreatRegistrationId,
                PayerOrReceiver = dto.PayerOrReceiver?.Trim() ?? string.Empty,
                PhoneNumber = dto.PhoneNumber?.Trim(),
                Description = dto.Description?.Trim() ?? string.Empty,
                Notes = dto.Notes?.Trim(),
                AttachmentUrl = dto.AttachmentUrl?.Trim(),
                CreatedByUserId = userId,
                CreatedByUserName = userFullName,
                CreatedAt = DateTime.UtcNow
            };

            _context.CashTransactions.Add(transaction);

            // Audit log
            _context.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                UserName = username,
                UserFullName = userFullName,
                Action = "Create",
                EntityName = "CashTransaction",
                EntityId = transaction.Id.ToString(),
                Description = $"Tạo phiếu {dto.Type}: {code} - {dto.Amount:N0}đ ({dto.Description})",
                Timestamp = DateTime.UtcNow.AddHours(7)
            });

            await _context.SaveChangesAsync();

            return Ok(new { success = true, transaction });
        }

        // PUT: api/finance/transactions/{id}
        [HttpPut("transactions/{id}")]
        public async Task<IActionResult> UpdateTransaction(Guid id, [FromBody] UpdateCashTransactionDto dto)
        {
            if (!await HasPermissionAsync("update"))
                return Forbid();

            var transaction = await _context.CashTransactions.FindAsync(id);
            if (transaction == null)
                return NotFound(new { message = "Không tìm thấy phiếu thu chi." });

            if (dto.Amount <= 0)
                return BadRequest(new { message = "Số tiền phải lớn hơn 0." });

            var (userId, username, userFullName) = GetCurrentUserInfo();

            transaction.Category = dto.Category?.Trim() ?? transaction.Category;
            transaction.Amount = dto.Amount;
            if (dto.TransactionDate.HasValue) transaction.TransactionDate = dto.TransactionDate.Value;
            if (!string.IsNullOrEmpty(dto.PaymentMethod)) transaction.PaymentMethod = dto.PaymentMethod;
            transaction.PayerOrReceiver = dto.PayerOrReceiver?.Trim() ?? transaction.PayerOrReceiver;
            transaction.PhoneNumber = dto.PhoneNumber?.Trim();
            transaction.Description = dto.Description?.Trim() ?? transaction.Description;
            transaction.Notes = dto.Notes?.Trim();
            transaction.AttachmentUrl = dto.AttachmentUrl?.Trim();
            transaction.UpdatedAt = DateTime.UtcNow;

            _context.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                UserName = username,
                UserFullName = userFullName,
                Action = "Update",
                EntityName = "CashTransaction",
                EntityId = transaction.Id.ToString(),
                Description = $"Cập nhật phiếu {transaction.TransactionCode}: {transaction.Amount:N0}đ",
                Timestamp = DateTime.UtcNow.AddHours(7)
            });

            await _context.SaveChangesAsync();

            return Ok(new { success = true, transaction });
        }

        // DELETE: api/finance/transactions/{id}
        [HttpDelete("transactions/{id}")]
        public async Task<IActionResult> DeleteTransaction(Guid id)
        {
            if (!await HasPermissionAsync("delete"))
                return Forbid();

            var transaction = await _context.CashTransactions.FindAsync(id);
            if (transaction == null)
                return NotFound(new { message = "Không tìm thấy phiếu thu chi." });

            var (userId, username, userFullName) = GetCurrentUserInfo();

            _context.CashTransactions.Remove(transaction);

            _context.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                UserName = username,
                UserFullName = userFullName,
                Action = "Delete",
                EntityName = "CashTransaction",
                EntityId = transaction.Id.ToString(),
                Description = $"Xóa phiếu {transaction.TransactionCode}: {transaction.Amount:N0}đ ({transaction.Description})",
                Timestamp = DateTime.UtcNow.AddHours(7)
            });

            await _context.SaveChangesAsync();

            return Ok(new { success = true, message = "Đã xóa phiếu thu chi thành công." });
        }

        // GET: api/finance/initial-balance
        [HttpGet("initial-balance")]
        public async Task<IActionResult> GetInitialBalance()
        {
            if (!await HasPermissionAsync("read"))
                return Forbid();

            decimal cash = 0;
            decimal bank = 0;

            var c = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialCash");
            if (c != null && decimal.TryParse(c.Value, out var cVal)) cash = cVal;

            var b = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialBank");
            if (b != null && decimal.TryParse(b.Value, out var bVal)) bank = bVal;

            return Ok(new { initialCash = cash, initialBank = bank });
        }

        // POST: api/finance/initial-balance
        [HttpPost("initial-balance")]
        public async Task<IActionResult> SetInitialBalance([FromBody] SetInitialBalanceDto dto)
        {
            if (!await HasPermissionAsync("update"))
                return Forbid();

            var c = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialCash");
            if (c == null)
            {
                _context.SystemSettings.Add(new SystemSetting { Key = "Finance_InitialCash", Value = dto.InitialCash.ToString() });
            }
            else
            {
                c.Value = dto.InitialCash.ToString();
            }

            var b = await _context.SystemSettings.FirstOrDefaultAsync(s => s.Key == "Finance_InitialBank");
            if (b == null)
            {
                _context.SystemSettings.Add(new SystemSetting { Key = "Finance_InitialBank", Value = dto.InitialBank.ToString() });
            }
            else
            {
                b.Value = dto.InitialBank.ToString();
            }

            await _context.SaveChangesAsync();

            return Ok(new { success = true, message = "Đã cập nhật số dư ban đầu thành công." });
        }
    }

    public class CreateCashTransactionDto
    {
        public string Type { get; set; } = "Income"; // Income or Expense
        public string Category { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateTime? TransactionDate { get; set; }
        public string PaymentMethod { get; set; } = "BankTransfer"; // Cash or BankTransfer
        public string? Source { get; set; }
        public Guid? RetreatId { get; set; }
        public Guid? RetreatRegistrationId { get; set; }
        public string? PayerOrReceiver { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Description { get; set; }
        public string? Notes { get; set; }
        public string? AttachmentUrl { get; set; }
    }

    public class UpdateCashTransactionDto
    {
        public string? Category { get; set; }
        public decimal Amount { get; set; }
        public DateTime? TransactionDate { get; set; }
        public string? PaymentMethod { get; set; }
        public string? PayerOrReceiver { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Description { get; set; }
        public string? Notes { get; set; }
        public string? AttachmentUrl { get; set; }
    }

    public class SetInitialBalanceDto
    {
        public decimal InitialCash { get; set; }
        public decimal InitialBank { get; set; }
    }
}
