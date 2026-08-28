using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class Attendance
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string TuSinhName { get; set; } = string.Empty;
        public DateTime CheckInTime { get; set; } = DateTimeHelper.VietnamNow;
        
        public Guid EventId { get; set; }
        public Event Event { get; set; } = null!;

        public string Status { get; set; } = "Present"; // Present, Absent, Excused
        public string? Notes { get; set; }
    }
}
