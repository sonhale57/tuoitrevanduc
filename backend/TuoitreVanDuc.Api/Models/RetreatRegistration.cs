using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class RetreatRegistration
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid RetreatId { get; set; }
        public Retreat Retreat { get; set; } = null!;
        public Guid MemberId { get; set; }
        public Member Member { get; set; } = null!;
        public bool BorrowAoTrang { get; set; }
        public Guid? ReferralRegistrationId { get; set; } // Đi cùng với thành viên đăng ký trước đó
        public int RegistrationNumber { get; set; } // Số thứ tự đăng ký trong khóa tu (1, 2, 3...)
        public string PickupPoint { get; set; } = string.Empty;
        // Free retreat statuses: PendingConfirmation, ConfirmedAttending, ConfirmedNotAttending
        // Paid retreat statuses: Registered, PaidRegistered, ConfirmedAttending, ConfirmedNotAttendingNotRefunded, ConfirmedNotAttendingRefunded
        public string Status { get; set; } = "Registered";
        public string? Notes { get; set; }
        public Guid? UserId { get; set; } // Nullable link if the user registers while logged in
        public DateTime RegistrationTime { get; set; } = DateTimeHelper.VietnamNow;
        
        // Check-in fields
        public string? CheckInStatus { get; set; } // null, CheckedIn, Absent
        public DateTime? CheckInTime { get; set; }

        // Áo tràng borrowing fields
        public string? AoTrangStatus { get; set; } // null, Borrowed, Returned
        public DateTime? BorrowAoTrangTime { get; set; }
        public DateTime? ReturnAoTrangTime { get; set; }

        // Family Group Division fields
        public int? FamilyGroupNumber { get; set; } // 1, 2, 3...
        public string? FamilyGroupName { get; set; } // e.g. "Gia Đình 1"
    }
}
