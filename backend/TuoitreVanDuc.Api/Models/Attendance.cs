using System;

namespace TuoitreVanDuc.Api.Models
{
    public class Attendance
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string TuSinhName { get; set; } = string.Empty;
        public DateTime CheckInTime { get; set; } = DateTime.UtcNow;
        
        public Guid EventId { get; set; }
        public Event Event { get; set; } = null!;

        public string Status { get; set; } = "Present"; // Present, Absent, Excused
        public string? Notes { get; set; }
    }
}
