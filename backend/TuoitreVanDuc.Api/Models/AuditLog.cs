using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class AuditLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid? UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string UserFullName { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty; // e.g. "UPDATE_REGISTRATION_STATUS", "DELETE_REGISTRATION"
        public string EntityName { get; set; } = string.Empty; // e.g. "RetreatRegistration"
        public string EntityId { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? IpAddress { get; set; }
        public DateTime Timestamp { get; set; } = DateTimeHelper.VietnamNow;
    }
}
