using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;


[ApiController]
[ApiVersion("1.0")]
[Route("api/v{version:apiVersion}/[controller]")]
public class CommentsController : ControllerBase
{
    private readonly MarketDbContext _context;

    public CommentsController(MarketDbContext context)
    {
        _context = context;
    }

    [HttpGet("{commentId:int}")]
    public async Task<IActionResult> GetComment(int commentId)
    {
        var comment = await _context.Comments.FindAsync(commentId);
        if (comment == null)
        {
            return NotFound();
        }
        var product = await _context.Products.FindAsync(comment.ProductId);
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (product == null)
        {
            return NotFound("Product not found");
        }

        bool isSeller = currentUsername != null && currentUsername == product.Username;
        if (product.IsDeleted || (!isSeller && !product.Status))
        {
            return NotFound("Product not found");
        }
        var response = new CommentResponse
        {
            CommentId = comment.CommentId,
            CommentText = comment.CommentText,
            Username = comment.Username,
            CreatedAt = comment.CreatedAt,
            IsSeller = comment.Username == product.Username
        };
        return Ok(response);
    }

    [Authorize]
    [HttpPost("product/{productId:int}")]
    public async Task<IActionResult> CreateComment(CreateCommentRequest comment, int productId)
    {
        if (comment == null)
        {
            return BadRequest("Comment request not found");
        }

        var product = await _context.Products.FindAsync(productId);
        if (product == null || product.IsDeleted)
        {
            return NotFound("Product not found");
        }

        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }

        bool isSeller = currentUsername == product.Username;
        if (!isSeller && !product.Status)
        {
            return NotFound("Product not found");
        }

        if (string.IsNullOrWhiteSpace(comment.CommentText))
        {
            return BadRequest("Komentar tidak boleh kosong");
        }

        var newComment = new Comments
        {
            CommentText = comment.CommentText,
            CreatedAt = DateTime.UtcNow,
            ProductId = productId,
            Username = currentUsername
        };
        _context.Comments.Add(newComment);

        if (!isSeller)
        {
            var newNotification = new Notifications
            {
                IsRead = false,
                Username = product.Username,
            };
            newComment.Notification = newNotification;
            _context.Notifications.Add(newNotification);
        }

        await _context.SaveChangesAsync();

        var response = new CommentResponse
        {
            CommentId = newComment.CommentId,
            CommentText = newComment.CommentText,
            Username = currentUsername,
            CreatedAt = newComment.CreatedAt,
            IsSeller = isSeller,
        };
        return Ok(response);
    }

    [HttpGet("product/{productId:int}")]
    public async Task<IActionResult> GetComments(int productId)
    {
        var product = await _context.Products.FindAsync(productId);
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (product == null)
        {
            return NotFound("Product not found");
        }

        bool isSeller = currentUsername != null && currentUsername == product.Username;
        if (product.IsDeleted || (!isSeller && !product.Status))
        {
            return NotFound("Product not found");
        }

        var comments = await _context.Comments.Where(c => c.ProductId == productId).OrderByDescending(c => c.CreatedAt).Select(c => new CommentResponse
        {
            CommentId = c.CommentId,
            CommentText = c.CommentText,
            Username = c.Username,
            CreatedAt = c.CreatedAt,
            IsSeller = c.Username == product.Username,
        }).ToListAsync();

        return Ok(comments);
    }
}
