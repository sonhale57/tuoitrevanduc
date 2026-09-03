using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TuoitreVanDuc.Api.Models
{
    public class CashTransaction
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        [MaxLength(50)]
        public string TransactionCode { get; set; } = string.Empty; // PT-YYYYMMDD-001 or PC-YYYYMMDD-001

        [Required]
        [MaxLength(20)]
        public string Type { get; set; } = "Income"; // "Income" (Thu) or "Expense" (Chi)

        [Required]
        [MaxLength(100)]
        public string Category { get; set; } = string.Empty; // e.g. "Học phí khóa tu", "Cúng dường / Công đức", "Ẩm thực tu sinh", "Thuê xe", "Hoàn phí"

        [Column(TypeName = "decimal(18,2)")]
        public decimal Amount { get; set; }

        public DateTime TransactionDate { get; set; } = DateTime.UtcNow;

        [Required]
        [MaxLength(30)]
        public string PaymentMethod { get; set; } = "BankTransfer"; // "Cash" (Tiền mặt) or "BankTransfer" (Chuyển khoản)

        [Required]
        [MaxLength(50)]
        public string Source { get; set; } = "Manual"; // "Manual", "RetreatRegistration", "SePayWebhook"

        public Guid? RetreatId { get; set; }
        public virtual Retreat? Retreat { get; set; }

        public Guid? RetreatRegistrationId { get; set; }
        public virtual RetreatRegistration? RetreatRegistration { get; set; }

        [MaxLength(255)]
        public string PayerOrReceiver { get; set; } = string.Empty; // Họ tên người nộp / nhận

        [MaxLength(50)]
        public string? PhoneNumber { get; set; }

        [MaxLength(1000)]
        public string Description { get; set; } = string.Empty; // Diễn giải lý do thu/chi

        public string? Notes { get; set; }

        public string? AttachmentUrl { get; set; } // Hóa đơn / chứng từ đính kèm

        public Guid? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
