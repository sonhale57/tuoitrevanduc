using System;
using System.Collections.Generic;

namespace TuoitreVanDuc.Api.Models
{
    public class Permission
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string GroupName { get; set; } = string.Empty;

        public ICollection<UserPermission> UserPermissions { get; set; } = new List<UserPermission>();
    }
}
