using System;

namespace TuoitreVanDuc.Api.Models
{
    public class Retreat
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public long Cost { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string DepartureTime { get; set; } = string.Empty;
        public string? PosterUrl { get; set; }
        public string PickupPoints { get; set; } = string.Empty; // Separated by '|'
        public int Quantity { get; set; }
        public int RegisteredCount { get; set; }
        public Guid? EventId { get; set; } // Auto-created corresponding Event
        public bool IsActive { get; set; } = true; // Switch to allow/disallow registrations
        public string? Notes { get; set; } // HTML Notes/Description
        public string? RetreatCode { get; set; } // Custom code to avoid SePay collisions (e.g. KT26)
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
