using System;

namespace TuoitreVanDuc.Api.Models
{
    public class EventInteraction
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid EventId { get; set; }
        public Guid? UserId { get; set; }
        public string IpAddress { get; set; } = string.Empty;
        public string InteractionType { get; set; } = string.Empty; // "Interested" or "Attending"
        public DateTime Date { get; set; }
    }
}
