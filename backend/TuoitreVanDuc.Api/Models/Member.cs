using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class Member
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string FullName { get; set; } = string.Empty;
        public string? DharmaName { get; set; }
        public string PhoneNumber { get; set; } = string.Empty;
        public string? EmergencyPhone { get; set; }
        public string IdentityCard { get; set; } = string.Empty; // CCCD, unique
        public string Gender { get; set; } = "Nam";
        public int BirthYear { get; set; }
        public DateTime CreatedAt { get; set; } = DateTimeHelper.VietnamNow;
    }
}
