using System;

namespace TuoitreVanDuc.Api.Models
{
    public class RetreatRegistration
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid RetreatId { get; set; }
        public Retreat Retreat { get; set; } = null!;
        public string FullName { get; set; } = string.Empty;
        public string? DharmaName { get; set; }
        public string PhoneNumber { get; set; } = string.Empty;
        public string? EmergencyPhone { get; set; }
        public string IdentityCard { get; set; } = string.Empty;
        public string Gender { get; set; } = "Nam";
        public int BirthYear { get; set; }
        public bool BorrowAoTrang { get; set; }
        public Guid? ReferralRegistrationId { get; set; } // Đi cùng với thành viên đăng ký trước đó
        public int RegistrationNumber { get; set; } // Số thứ tự đăng ký trong khóa tu (1, 2, 3...)
        public string Email { get; set; } = string.Empty;
        public string PickupPoint { get; set; } = string.Empty;
        public string Status { get; set; } = "Registered"; // Registered, Approved, Cancelled
        public string? Notes { get; set; }
        public Guid? UserId { get; set; } // Nullable link if the user registers while logged in
        public DateTime RegistrationTime { get; set; } = DateTime.UtcNow;
    }
}
