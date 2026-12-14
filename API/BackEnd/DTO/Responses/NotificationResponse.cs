
public class NotificationResponse
{
    public int NotificationId { get; set; }
    public string BuyerName { get; set; } = string.Empty;
    public string CommentPreview { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsRead { get; set; }
    public int ProductId { get; set; }
    public string? BuyerAvatarUrl { get; set; }
}
