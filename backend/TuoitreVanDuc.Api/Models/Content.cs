using System;

namespace TuoitreVanDuc.Api.Models
{
    public class Content
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public string? Slug { get; set; }
        public string Body { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // e.g., Post, Comment, Gallery, Banner
        public string? ImageUrl { get; set; }
        public Guid? AuthorId { get; set; }
        public User? Author { get; set; }
        
        // Category relation
        public Guid? CategoryId { get; set; }
        public Category? Category { get; set; }

        // Journalism fields
        public string? Sapo { get; set; }
        public string? AuthorName { get; set; }
        public string? Source { get; set; }
        public string Status { get; set; } = "Published"; // Draft, Published

        // SEO fields
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public string? MetaKeywords { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
