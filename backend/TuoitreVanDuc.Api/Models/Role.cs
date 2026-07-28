using System;
using System.Collections.Generic;

namespace TuoitreVanDuc.Api.Models
{
    public class Role
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty; // e.g., Admin, Moderator, TuSinh

        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    }
}
