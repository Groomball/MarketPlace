public class CommentResponse
{
    public int CommentId { get; set; }
    public string CommentText { get; set; } = string.Empty;
    public string Username { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool IsSeller { get; set; }
}