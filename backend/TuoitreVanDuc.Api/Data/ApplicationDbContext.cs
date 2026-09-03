using Microsoft.EntityFrameworkCore;
using TuoitreVanDuc.Api.Models;

namespace TuoitreVanDuc.Api.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<Role> Roles { get; set; } = null!;
        public DbSet<UserRole> UserRoles { get; set; } = null!;
        public DbSet<Permission> Permissions { get; set; } = null!;
        public DbSet<UserPermission> UserPermissions { get; set; } = null!;
        public DbSet<Category> Categories { get; set; } = null!;
        public DbSet<Content> Contents { get; set; } = null!;
        public DbSet<Event> Events { get; set; } = null!;
        public DbSet<Attendance> Attendances { get; set; } = null!;
        public DbSet<Retreat> Retreats { get; set; } = null!;
        public DbSet<RetreatRegistration> RetreatRegistrations { get; set; } = null!;
        public DbSet<EventInteraction> EventInteractions { get; set; } = null!;
        public DbSet<HeroSetting> HeroSettings { get; set; } = null!;
        public DbSet<GalleryImage> GalleryImages { get; set; } = null!;
        public DbSet<VideoPlaylist> VideoPlaylists { get; set; } = null!;
        public DbSet<ContentComment> ContentComments { get; set; } = null!;
        public DbSet<ContentReaction> ContentReactions { get; set; } = null!;
        public DbSet<SystemSetting> SystemSettings { get; set; } = null!;
        public DbSet<Member> Members { get; set; } = null!;
        public DbSet<AuditLog> AuditLogs { get; set; } = null!;
        public DbSet<DynamicForm> DynamicForms { get; set; } = null!;
        public DbSet<DynamicFormSubmission> DynamicFormSubmissions { get; set; } = null!;
        public DbSet<CashTransaction> CashTransactions { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure unique index for Member IdentityCard (CCCD)
            modelBuilder.Entity<Member>()
                .HasIndex(m => m.IdentityCard)
                .IsUnique();

            // Configure Content to Category relationship
            modelBuilder.Entity<Content>()
                .HasOne(c => c.Category)
                .WithMany(cat => cat.Contents)
                .HasForeignKey(c => c.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);

            // Configure many-to-many for User and Role
            modelBuilder.Entity<UserRole>()
                .HasKey(ur => new { ur.UserId, ur.RoleId });

            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.User)
                .WithMany(u => u.UserRoles)
                .HasForeignKey(ur => ur.UserId);

            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.Role)
                .WithMany(r => r.UserRoles)
                .HasForeignKey(ur => ur.RoleId);

            // Configure many-to-many for User and Permission
            modelBuilder.Entity<UserPermission>()
                .HasKey(up => new { up.UserId, up.PermissionId });

            modelBuilder.Entity<UserPermission>()
                .HasOne(up => up.User)
                .WithMany(u => u.UserPermissions)
                .HasForeignKey(up => up.UserId);

            modelBuilder.Entity<UserPermission>()
                .HasOne(up => up.Permission)
                .WithMany(p => p.UserPermissions)
                .HasForeignKey(up => up.PermissionId);

            // Configure ContentReaction unique constraint
            modelBuilder.Entity<ContentReaction>()
                .HasIndex(r => new { r.ContentId, r.UserId, r.Type })
                .IsUnique();

            // Configure cascade deletes for ContentComment/ContentReaction
            modelBuilder.Entity<ContentComment>()
                .HasOne(c => c.Content)
                .WithMany()
                .HasForeignKey(c => c.ContentId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ContentReaction>()
                .HasOne(r => r.Content)
                .WithMany()
                .HasForeignKey(r => r.ContentId)
                .OnDelete(DeleteBehavior.Cascade);

            // Seed initial roles and admin user
            var adminRoleId = Guid.Parse("11111111-1111-1111-1111-111111111111");
            var userRoleId = Guid.Parse("22222222-2222-2222-2222-222222222222");

            modelBuilder.Entity<Role>().HasData(
                new Role { Id = adminRoleId, Name = "Admin" },
                new Role { Id = userRoleId, Name = "User" }
            );
        }
    }
}
