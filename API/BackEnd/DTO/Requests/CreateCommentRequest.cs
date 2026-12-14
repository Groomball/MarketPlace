using System.ComponentModel.DataAnnotations;

public class CreateCommentRequest
{
    [Required][MaxLength(500)]public string CommentText { get; set; } = string.Empty;
}