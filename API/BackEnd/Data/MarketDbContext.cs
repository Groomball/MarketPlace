using Microsoft.EntityFrameworkCore;
public class MarketDbContext : DbContext
{
    public DbSet<User> User { get; set; }
    public DbSet<Products> Products { get; set; }
    public DbSet<Comments> Comments { get; set; }
    public DbSet<Notifications> Notifications { get; set; }
    public DbSet<ProductImages> ProductImages { get; set; }

    public MarketDbContext(DbContextOptions<MarketDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<Comments>().HasOne(c => c.Notification).WithOne(n => n.Comment).HasForeignKey<Notifications>(n => n.CommentId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<User>().HasMany(u => u.Products).WithOne(p => p.User).HasForeignKey(p => p.Username).OnDelete(DeleteBehavior.NoAction); // dont need .HasForeignKey<Products> since EF core can infer in one to many relationships (and it doesnt have that function in one to many)
        modelBuilder.Entity<Products>().HasMany(p => p.ProductImages).WithOne(i => i.Product).HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<Comments>().HasOne(c => c.Product).WithMany(p => p.Comments).HasForeignKey(c => c.ProductId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<Comments>().HasOne(c => c.User).WithMany().HasForeignKey(c => c.Username).OnDelete(DeleteBehavior.NoAction); // we don't have Icollection in User to comment
        modelBuilder.Entity<Notifications>().HasOne(n => n.User).WithMany().HasForeignKey(n => n.Username).OnDelete(DeleteBehavior.NoAction);
        modelBuilder.Entity<Comments>().Property(c => c.CreatedAt).HasDefaultValueSql("SYSDATETIME()");
        modelBuilder.Entity<Products>().Property(p => p.Status).HasDefaultValue(true);
        modelBuilder.Entity<Products>().Property(p => p.IsDeleted).HasDefaultValue(false);
        modelBuilder.Entity<Notifications>().Property(n => n.IsRead).HasDefaultValue(false);
    }

}