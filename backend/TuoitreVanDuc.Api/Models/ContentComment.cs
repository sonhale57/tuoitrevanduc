using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TuoitreVanDuc.Api.Models
{
    public class ContentComment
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
        public string Text { get; set; } = string.Empty;

        public Guid? ParentCommentId { get; set; }

        [ForeignKey("ParentCommentId")]
        public ContentComment? ParentComment { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
