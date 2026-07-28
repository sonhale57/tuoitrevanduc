using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TuoitreVanDuc.Api.Models
{
    public class ContentReaction
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public Guid ContentId { get; set; }

        [ForeignKey("ContentId")]
        public Content? Content { get; set; }

        [Required]
        public Guid UserId { get; set; }

        [ForeignKey("UserId")]
        public User? User { get; set; }

        [Required]
        [MaxLength(50)]
        public string Type { get; set; } = "Like"; // e.g., Like, Heart
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
