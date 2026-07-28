using System;
using System.Collections.Generic;

namespace TuoitreVanDuc.Api.Models
{
    public class Category
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Description { get; set; }
        public int DisplayOrder { get; set; } = 0;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation property
        [System.Text.Json.Serialization.JsonIgnore]
        public ICollection<Content> Contents { get; set; } = new List<Content>();
    }
}
