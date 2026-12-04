using System;
using TuoitreVanDuc.Api.Helpers;

namespace TuoitreVanDuc.Api.Models
{
    public class DynamicFormSubmission
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid FormId { get; set; }
        public DynamicForm? Form { get; set; }
        public int RegistrationNumber { get; set; } = 0;

        // Fixed field values
        public string FullName { get; set; } = string.Empty;
        public string? DharmaName { get; set; }
        public int? BirthYear { get; set; }
        public string? IdentityCard { get; set; }
        public string PhoneNumber { get; set; } = string.Empty;
        public string? Gender { get; set; }
        public string? Address { get; set; }

        // Custom 10 field values
        public string? Custom1_Value { get; set; }
        public string? Custom2_Value { get; set; }
        public string? Custom3_Value { get; set; }
        public string? Custom4_Value { get; set; }
        public string? Custom5_Value { get; set; }
        public string? Custom6_Value { get; set; }
        public string? Custom7_Value { get; set; }
        public string? Custom8_Value { get; set; }
        public string? Custom9_Value { get; set; }
        public string? Custom10_Value { get; set; }

        public string Status { get; set; } = "Submitted"; // Submitted, Approved, Rejected
        public DateTime SubmittedAt { get; set; } = DateTimeHelper.VietnamNow;
    }
}
