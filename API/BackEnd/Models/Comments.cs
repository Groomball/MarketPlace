using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("Comments")]

public class Comments
{
    [Key][Column("comment_id", TypeName = "int")][Required] public int CommentId { get; set; }
    [Column("comment_text", TypeName = "varchar(500)")][Required][MaxLength(500)] public string CommentText { get; set; }
    [Column("created_at", TypeName = "datetime2")][Required] public DateTime CreatedAt { get; set; }
    [Column("product_id", TypeName = "int")][Required] public int ProductId { get; set; }
    [Column("username", TypeName = "varchar(50)")][Required][MaxLength(50)] public string Username { get; set; }

    public User User { get; set; }
    public Products Product {  get; set; }
    public Notifications? Notification { get; set; } // EF Core's relationship fixup can synchronize the navigation properties when both objects are tracked by the same DbContext (so no need public Notifications Notification { get; set; }), Notifications? since we create Comments BEFORE Notifications
}