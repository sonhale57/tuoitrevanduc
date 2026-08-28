using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TuoitreVanDuc.Api.Data;
using TuoitreVanDuc.Api.Models;
using System;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace TuoitreVanDuc.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SePayController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;

        public SePayController(ApplicationDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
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
            if (dto == null)
            {
                return BadRequest(new { success = false, message = "Invalid payload" });
            }

            var contentToSearch = $"{dto.Content} {dto.Description} {dto.Code} {dto.ReferenceCode}".Trim();
            if (string.IsNullOrWhiteSpace(contentToSearch))
            {
                return BadRequest(new { success = false, message = "Invalid payload: no content, description or code provided" });
            }

            // Extract STT from transfer content. Expected formats: PAYSEPAY123, PAY SEPAY 123, PAYSEPAY_123, PAYSEPAY123 VTAD5
            var match = Regex.Match(contentToSearch, @"(?:PAY\s*SEPAY|PAYSEPAY)[\s\-_]*(\d+)", RegexOptions.IgnoreCase);
            if (match.Success && int.TryParse(match.Groups[1].Value, out int regNumber))
            {
                // First try prioritizing unpaid registrations (Registered or PendingConfirmation)
                var registration = await _context.RetreatRegistrations
                    .Include(r => r.Retreat)
                    .Include(r => r.Member)
                    .Where(r => r.RegistrationNumber == regNumber && (r.Status == "Registered" || r.Status == "PendingConfirmation"))
                    .OrderByDescending(r => r.RegistrationTime)
                    .FirstOrDefaultAsync();

                if (registration == null)
                {
                    // Fallback to any active non-cancelled registration
                    registration = await _context.RetreatRegistrations
                        .Include(r => r.Retreat)
                        .Include(r => r.Member)
                        .Where(r => r.RegistrationNumber == regNumber && r.Status != "Cancelled")
                        .OrderByDescending(r => r.RegistrationTime)
                        .FirstOrDefaultAsync();
                }

                if (registration != null)
                {
                    if (registration.Status == "Registered" || registration.Status == "PendingConfirmation")
                    {
                        registration.Status = "PaidRegistered";
                        await _context.SaveChangesAsync();
                        return Ok(new { success = true, message = $"Successfully updated registration STT #{regNumber} to PaidRegistered" });
                    }
                    return Ok(new { success = true, message = $"Registration STT #{regNumber} already processed ({registration.Status})" });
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

                var json = await response.Content.ReadAsStringAsync();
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

                        long amountIn = tx.TryGetProperty("amount_in", out var ai) && ai.ValueKind == JsonValueKind.Number ? ai.GetInt64() : 0;
                        string transferType = tx.TryGetProperty("transfer_type", out var tt) ? tt.GetString() ?? "" : (tx.TryGetProperty("transferType", out var tt2) ? tt2.GetString() ?? "" : "");

                        if (amountIn > 0 || transferType.Equals("in", StringComparison.OrdinalIgnoreCase))
                        {
                            var match = Regex.Match(fullText, @"(?:PAY\s*SEPAY|PAYSEPAY)[\s\-_]*(\d+)", RegexOptions.IgnoreCase);
                            if (match.Success && match.Groups[1].Value == regNumStr)
                            {
                                return true;
                            }
                            if (fullText.Contains(regIdStr, StringComparison.OrdinalIgnoreCase))
                            {
                                return true;
                            }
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
