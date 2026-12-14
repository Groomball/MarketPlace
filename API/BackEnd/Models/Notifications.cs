using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("Notifications")]

public class Notifications
{
    [Key][Column("notification_id", TypeName = "int")][Required] public int NotificationId { get; set; }
    [Column("is_read", TypeName = "bit")][Required] public bool IsRead { get; set; }
    [Column("comment_id", TypeName = "int")][Required] public int CommentId { get; set; }
    [Column("username", TypeName = "varchar(50)")][Required][MaxLength(50)] public string Username { get; set; }

    public User User { get; set; }
    public Comments Comment { get; set; }
}