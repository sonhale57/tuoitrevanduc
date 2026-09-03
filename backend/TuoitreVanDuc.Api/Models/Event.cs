using System;

namespace TuoitreVanDuc.Api.Models
{
    public class Event
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public DateTime Date { get; set; }
        public string Location { get; set; } = string.Empty;
        public string? Thumbnail { get; set; }
        public string? Url { get; set; }
        public int InterestedCount { get; set; }
        public int AttendingCount { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}

