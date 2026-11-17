using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class DynamicForm
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string FormCategory { get; set; } = "General"; // QuyY, CTV, SuKien, General...
        public string? QuyYDate { get; set; } // Ngày Quy Y (Dòng 3 khi in Phái Quy Y)
        public bool IsActive { get; set; } = true;

        // Fixed fields config (Show / Require)
        public bool RequireFullName { get; set; } = true;

        public bool ShowDharmaName { get; set; } = true;
        public bool RequireDharmaName { get; set; } = false;

        public bool ShowBirthYear { get; set; } = true;
        public bool RequireBirthYear { get; set; } = false;

        public bool ShowIdentityCard { get; set; } = true;
        public bool RequireIdentityCard { get; set; } = false;

        public bool RequirePhoneNumber { get; set; } = true;

        public bool ShowGender { get; set; } = true;
        public bool RequireGender { get; set; } = false;

        public bool ShowAddress { get; set; } = true;
        public bool RequireAddress { get; set; } = false;

        // Custom Fields (10 fields)
        public string? Custom1_Label { get; set; }
        public bool Custom1_Required { get; set; }

        public string? Custom2_Label { get; set; }
        public bool Custom2_Required { get; set; }

        public string? Custom3_Label { get; set; }
        public bool Custom3_Required { get; set; }

        public string? Custom4_Label { get; set; }
        public bool Custom4_Required { get; set; }

        public string? Custom5_Label { get; set; }
        public bool Custom5_Required { get; set; }

        public string? Custom6_Label { get; set; }
        public bool Custom6_Required { get; set; }

        public string? Custom7_Label { get; set; }
        public bool Custom7_Required { get; set; }

        public string? Custom8_Label { get; set; }
        public bool Custom8_Required { get; set; }

        public string? Custom9_Label { get; set; }
        public bool Custom9_Required { get; set; }

        public string? Custom10_Label { get; set; }
        public bool Custom10_Required { get; set; }

        public DateTime CreatedAt { get; set; } = DateTimeHelper.VietnamNow;
    }
}
