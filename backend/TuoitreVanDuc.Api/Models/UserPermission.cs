using System;
using System.Text.Json.Serialization;

namespace TuoitreVanDuc.Api.Models
{
    public class UserPermission
    {
        public Guid UserId { get; set; }
        
        [JsonIgnore]
        public User User { get; set; } = null!;

        public Guid PermissionId { get; set; }
        public Permission Permission { get; set; } = null!;

        public bool CanCreate { get; set; }
        public bool CanRead { get; set; }
        public bool CanUpdate { get; set; }
        public bool CanDelete { get; set; }
    }
}
