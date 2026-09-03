using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using System;
using System.Linq;
using System.Net.Http;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Extensions.Caching.Memory;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SePayController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IMemoryCache _cache;

        public SePayController(ApplicationDbContext context, IConfiguration configuration, IMemoryCache cache)
        {
            _context = context;
            _configuration = configuration;
            _cache = cache;
        }

        // GET: api/sepay/config
        [HttpGet("config")]
        public IActionResult GetConfig()
        {
            var bankName = _configuration["SePay:BankName"] ?? "MBBank";
            var accountNumber = _configuration["SePay:AccountNumber"] ?? "0333333333";
            var accountName = _configuration["SePay:AccountName"] ?? "CHUA VAN DUC";

            return Ok(new
            {
                bankName,
                accountNumber,
                accountName
            });
        }

        // POST: api/sepay/webhook
        [HttpPost("webhook")]
        public async Task<IActionResult> Webhook([FromBody] SePayWebhookDto dto)
        {
            // Verify SePay Webhook Token / API Key if configured in appsettings
            var expectedKey = _configuration["SePay:ApiKey"] ?? _configuration["SePay:WebhookSecret"];
            if (!string.IsNullOrEmpty(expectedKey))
            {
                var authHeader = Request.Headers["Authorization"].FirstOrDefault() ?? "";
                bool isAuthorized = authHeader.Contains(expectedKey, StringComparison.OrdinalIgnoreCase) ||
                                    (Request.Headers.TryGetValue("X-SePay-Secret", out var customSecret) && customSecret == expectedKey);
                if (!isAuthorized)
                {
                    return Unauthorized(new { success = false, message = "Xác thực SePay Webhook không hợp lệ." });
                }
            }

            if (dto == null)
            {
                return BadRequest(new { success = false, message = "Invalid payload" });
            }

            var contentToSearch = $"{dto.Content} {dto.Description} {dto.Code} {dto.ReferenceCode}".Trim();
            if (string.IsNullOrWhiteSpace(contentToSearch))
            {
                return BadRequest(new { success = false, message = "Invalid payload: no content, description or code provided" });
            }

            // Extract RetreatCode and STT (RegistrationNumber) from transaction content
            var match = Regex.Match(contentToSearch, @"PAY\s*([A-Za-z0-9]+)[\s\-_]+(\d+)", RegexOptions.IgnoreCase);
            string? retreatCode = null;
            int regNumber = 0;
            bool found = false;

            if (match.Success && int.TryParse(match.Groups[2].Value, out regNumber))
            {
                retreatCode = match.Groups[1].Value.ToUpper();
                found = true;
            }
            else
            {
                // Fallback to old style PAYSEPAY<STT>
                var oldMatch = Regex.Match(contentToSearch, @"PAY\s*SEP[A-Z]*[\s\-_]*(\d+)", RegexOptions.IgnoreCase);
                if (oldMatch.Success && int.TryParse(oldMatch.Groups[1].Value, out regNumber))
                {
                    retreatCode = "SEPAY";
                    found = true;
                }
            }

            if (found)
            {
                // First try prioritizing unpaid registrations (Registered or PendingConfirmation) matching the retreat code
                var registration = await _context.RetreatRegistrations
                    .Include(r => r.Retreat)
                    .Include(r => r.Member)
                    .Where(r => r.RegistrationNumber == regNumber && 
                               (r.Status == "Registered" || r.Status == "PendingConfirmation") &&
                               (r.Retreat.RetreatCode == retreatCode || 
                                (retreatCode == "SEPAY" && (string.IsNullOrEmpty(r.Retreat.RetreatCode) || r.Retreat.RetreatCode.ToUpper() == "SEPAY"))))
                    .OrderByDescending(r => r.RegistrationTime)
                    .FirstOrDefaultAsync();

                if (registration == null)
                {
                    // Fallback to any active non-cancelled registration matching the retreat code
                    registration = await _context.RetreatRegistrations
                        .Include(r => r.Retreat)
                        .Include(r => r.Member)
                        .Where(r => r.RegistrationNumber == regNumber && 
                                   r.Status != "Cancelled" &&
                                   (r.Retreat.RetreatCode == retreatCode || 
                                    (retreatCode == "SEPAY" && (string.IsNullOrEmpty(r.Retreat.RetreatCode) || r.Retreat.RetreatCode.ToUpper() == "SEPAY"))))
                        .OrderByDescending(r => r.RegistrationTime)
                        .FirstOrDefaultAsync();
                }

                if (registration != null)
                {
                    if (registration.Status == "Registered" || registration.Status == "PendingConfirmation")
                    {
                        registration.Status = "PaidRegistered";
                        await _context.SaveChangesAsync();
                        await CreateIncomeTransactionForRegistrationAsync(registration, dto.TransferAmount > 0 ? (decimal)dto.TransferAmount : null);
                        return Ok(new { success = true, message = $"Successfully updated registration STT #{regNumber} in Retreat '{retreatCode}' to PaidRegistered" });
                    }
                    return Ok(new { success = true, message = $"Registration STT #{regNumber} in Retreat '{retreatCode}' already processed ({registration.Status})" });
                }
            }

            // Fallback: try searching by registration ID if content has GUID
            var guidMatch = Regex.Match(contentToSearch, @"[0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}");
            if (guidMatch.Success && Guid.TryParse(guidMatch.Value, out Guid regId))
            {
                var registration = await _context.RetreatRegistrations
                    .Include(r => r.Retreat)
                    .Include(r => r.Member)
                    .FirstOrDefaultAsync(r => r.Id == regId);

                if (registration != null)
                {
                    if (registration.Status == "Registered" || registration.Status == "PendingConfirmation")
                    {
                        registration.Status = "PaidRegistered";
                        await _context.SaveChangesAsync();
                        await CreateIncomeTransactionForRegistrationAsync(registration, dto.TransferAmount > 0 ? (decimal)dto.TransferAmount : null);
                        return Ok(new { success = true, message = $"Successfully updated registration ID {regId} to PaidRegistered" });
                    }
                    return Ok(new { success = true, message = $"Registration ID {regId} already processed ({registration.Status})" });
                }
            }

            return Ok(new { success = false, message = "No matching registration found in transaction content" });
        }

        // POST: api/sepay/verify-payment/{registrationId}
        [HttpPost("verify-payment/{registrationId}")]
        public async Task<IActionResult> VerifyPayment(Guid registrationId)
        {
            var registration = await _context.RetreatRegistrations
                .Include(r => r.Retreat)
                .Include(r => r.Member)
                .FirstOrDefaultAsync(r => r.Id == registrationId);

            if (registration == null)
            {
                return NotFound(new { message = "Không tìm thấy thông tin đăng ký." });
            }

            if (registration.Status == "PaidRegistered" || registration.Status == "ConfirmedAttending")
            {
                return Ok(new
                {
                    isPaid = true,
                    status = registration.Status,
                    message = "Đã xác nhận thanh toán thành công!",
                    registration
                });
            }

            // Verify payment against SePay API
            bool isPaid = await CheckSePayApiForPaymentAsync(registration);
            if (isPaid)
            {
                registration.Status = "PaidRegistered";
                await _context.SaveChangesAsync();
                await CreateIncomeTransactionForRegistrationAsync(registration);
                return Ok(new
                {
                    isPaid = true,
                    status = registration.Status,
                    message = "Thanh toán đã được xác nhận thành công!",
                    registration
                });
            }

            return Ok(new
            {
                isPaid = false,
                status = registration.Status,
                message = "Hệ thống chưa ghi nhận giao dịch chuyển khoản cho đăng ký này. Vui lòng đảm bảo đã chuyển khoản đúng nội dung.",
                registration
            });
        }

        // GET: api/sepay/check-status/{registrationId}
        [HttpGet("check-status/{registrationId}")]
        public async Task<IActionResult> CheckStatus(Guid registrationId)
        {
            var registration = await _context.RetreatRegistrations
                .Include(r => r.Retreat)
                .Include(r => r.Member)
                .FirstOrDefaultAsync(r => r.Id == registrationId);

            if (registration == null)
            {
                return NotFound(new { message = "Không tìm thấy thông tin đăng ký." });
            }

            bool isPaid = registration.Status == "PaidRegistered" || registration.Status == "ConfirmedAttending";

            if (!isPaid)
            {
                // Active polling fallback: Query SePay Transactions API if Webhook was delayed or not received
                bool apiPaid = await CheckSePayApiForPaymentAsync(registration);
                if (apiPaid)
                {
                    registration.Status = "PaidRegistered";
                    await _context.SaveChangesAsync();
                    await CreateIncomeTransactionForRegistrationAsync(registration);
                    isPaid = true;
                }
            }

            return Ok(new
            {
                isPaid,
                status = registration.Status,
                registration
            });
        }

        private async Task CreateIncomeTransactionForRegistrationAsync(RetreatRegistration registration, decimal? amountOverride = null)
        {
            try
            {
                var exists = await _context.CashTransactions.AnyAsync(t => t.RetreatRegistrationId == registration.Id && t.Type == "Income");
                if (exists) return;

                decimal amount = amountOverride ?? (decimal)(registration.Retreat?.Cost ?? 0);
                if (amount <= 0) return;

                var txDate = DateTime.UtcNow;
                var dateStr = txDate.ToString("yyyyMMdd");
                var startOfDay = txDate.Date;
                var endOfDay = startOfDay.AddDays(1).AddTicks(-1);
                var countToday = await _context.CashTransactions.CountAsync(t => t.Type == "Income" && t.TransactionDate >= startOfDay && t.TransactionDate <= endOfDay);
                var code = $"PT-{dateStr}-{(countToday + 1):D3}";

                var payerName = registration.Member?.FullName ?? "Tu sinh";
                var dharmaName = !string.IsNullOrEmpty(registration.Member?.DharmaName) ? $" ({registration.Member.DharmaName})" : "";
                var retreatTitle = registration.Retreat?.Title ?? "Khóa tu học";

                var transaction = new CashTransaction
                {
                    Id = Guid.NewGuid(),
                    TransactionCode = code,
                    Type = "Income",
                    Category = "Học phí khóa tu",
                    Amount = amount,
                    TransactionDate = txDate,
                    PaymentMethod = "BankTransfer",
                    Source = "RetreatRegistration",
                    RetreatId = registration.RetreatId,
                    RetreatRegistrationId = registration.Id,
                    PayerOrReceiver = $"{payerName}{dharmaName}",
                    PhoneNumber = registration.Member?.PhoneNumber,
                    Description = $"Thu tiền đăng ký khóa tu: {retreatTitle} - Tu sinh #{registration.RegistrationNumber} {payerName}",
                    Notes = "Tự động ghi nhận từ cổng thanh toán SePay",
                    CreatedByUserName = "Hệ thống SePay",
                    CreatedAt = DateTime.UtcNow
                };

                _context.CashTransactions.Add(transaction);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SePay CreateIncomeTransaction Error] {ex.Message}");
            }
        }

        /// <summary>
        /// Queries SePay User API (/userapi/transactions/list) to check if a matching payment has been received
        /// </summary>
        private async Task<bool> CheckSePayApiForPaymentAsync(RetreatRegistration registration)
        {
            try
            {
                var apiKey = _configuration["SePay:ApiKey"] ?? _configuration["SePay:WebhookSecret"];
                if (string.IsNullOrWhiteSpace(apiKey)) return false;

                var accountNumber = _configuration["SePay:AccountNumber"] ?? "11130767";

                if (!_cache.TryGetValue("SePayLatestTransactions", out string json))
                {
                    using var client = new HttpClient();
                    client.Timeout = TimeSpan.FromSeconds(5);
                    client.DefaultRequestHeaders.Add("Authorization", $"Bearer {apiKey}");

                    var url = $"https://my.sepay.vn/userapi/transactions/list?account_number={accountNumber}&limit=20";
                    var response = await client.GetAsync(url);
                    if (!response.IsSuccessStatusCode)
                    {
                        // Fallback to 'Apikey {key}' header format if Bearer returns 401/403
                        client.DefaultRequestHeaders.Remove("Authorization");
                        client.DefaultRequestHeaders.Add("Authorization", $"Apikey {apiKey}");
                        response = await client.GetAsync(url);
                        if (!response.IsSuccessStatusCode) return false;
                    }

                    json = await response.Content.ReadAsStringAsync();

                    var cacheOptions = new MemoryCacheEntryOptions().SetAbsoluteExpiration(TimeSpan.FromSeconds(30));
                    _cache.Set("SePayLatestTransactions", json, cacheOptions);
                }

                using var doc = JsonDocument.Parse(json);
                var root = doc.RootElement;

                if (root.TryGetProperty("transactions", out var transactions) && transactions.ValueKind == JsonValueKind.Array)
                {
                    var regNumStr = registration.RegistrationNumber.ToString();
                    var regIdStr = registration.Id.ToString();

                    foreach (var tx in transactions.EnumerateArray())
                    {
                        var content = tx.TryGetProperty("transaction_content", out var c) ? c.GetString() ?? "" : "";
                        var desc = tx.TryGetProperty("description", out var d) ? d.GetString() ?? "" : "";
                        var code = tx.TryGetProperty("code", out var cd) ? cd.GetString() ?? "" : "";
                        var fullText = $"{content} {desc} {code}".Trim();
                        System.IO.File.AppendAllText("sepay_debug.log", $"[SePay Debug] Parsing tx: {fullText}\n");

                        decimal amountIn = 0;
                        if (tx.TryGetProperty("amount_in", out var ai))
                        {
                            if (ai.ValueKind == JsonValueKind.Number) amountIn = ai.GetDecimal();
                            else if (ai.ValueKind == JsonValueKind.String && decimal.TryParse(ai.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var parsedAmt)) amountIn = parsedAmt;
                        }
                        
                        string transferType = tx.TryGetProperty("transfer_type", out var tt) ? tt.GetString() ?? "" : (tx.TryGetProperty("transferType", out var tt2) ? tt2.GetString() ?? "" : "");

                        if (amountIn > 0 || transferType.Equals("in", StringComparison.OrdinalIgnoreCase))
                        {
                            var match = Regex.Match(fullText, @"PAY\s*([A-Za-z0-9]+)[\s\-_]+(\d+)", RegexOptions.IgnoreCase);
                            string? txRetreatCode = null;
                            int txRegNumber = 0;
                            bool txFound = false;

                            if (match.Success && int.TryParse(match.Groups[2].Value, out txRegNumber))
                            {
                                txRetreatCode = match.Groups[1].Value.ToUpper();
                                txFound = true;
                            }
                            else
                            {
                                var oldMatch = Regex.Match(fullText, @"PAY\s*SEP[A-Z]*[\s\-_]*(\d+)", RegexOptions.IgnoreCase);
                                if (oldMatch.Success && int.TryParse(oldMatch.Groups[1].Value, out txRegNumber))
                                {
                                    txRetreatCode = "SEPAY";
                                    txFound = true;
                                }
                            }

                            if (txFound && txRegNumber == registration.RegistrationNumber)
                            {
                                var currentRetreatCode = (registration.Retreat.RetreatCode ?? "SEPAY").ToUpper();
                                if (txRetreatCode == currentRetreatCode || (currentRetreatCode == "SEPAY" && txRetreatCode == "SEPAY"))
                                {
                                    System.IO.File.AppendAllText("sepay_debug.log", $"[SePay Debug] SUCCESS by RetreatCode: {txRetreatCode} and STT: {txRegNumber}!\n");
                                    return true;
                                }
                            }

                            if (fullText.Contains(regIdStr, StringComparison.OrdinalIgnoreCase))
                            {
                                System.IO.File.AppendAllText("sepay_debug.log", $"[SePay Debug] SUCCESS by Guid!\n");
                                return true;
                            }
                        }
                        else
                        {
                            System.IO.File.AppendAllText("sepay_debug.log", $"[SePay Debug] Amount/Type failed. amountIn: {amountIn}, transferType: {transferType}\n");
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SePay API Check Warning] {ex.Message}");
            }
            return false;
        }
    }

    public class SePayWebhookDto
    {
        public long? Id { get; set; }
        public string? Gateway { get; set; }
        public string? TransactionDate { get; set; }
        public string? AccountNumber { get; set; }
        public string? Code { get; set; }
        public string Content { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? TransferType { get; set; }
        public long TransferAmount { get; set; }
        public string? ReferenceCode { get; set; }
    }
}
