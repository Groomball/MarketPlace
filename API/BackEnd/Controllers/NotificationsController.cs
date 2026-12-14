using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/[controller]")]
public class NotificationsController : ControllerBase
{
    private readonly MarketDbContext _context;

    public NotificationsController(MarketDbContext context)
    {
        _context = context;
    }

    [Authorize]
    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }

        var notifications = await _context.Notifications.Where(n => n.Username == currentUsername).Include(n => n.Comment).ThenInclude(c => c.User).OrderByDescending(n => n.Comment.CreatedAt).ToListAsync();

        var response = notifications.Select(n => new NotificationResponse
        {
            NotificationId = n.NotificationId,
            BuyerName = n.Comment.User.FirstName + " " + (n.Comment.User.LastName ?? ""),
            CommentPreview = n.Comment.CommentText,
            CreatedAt = DateTime.SpecifyKind(n.Comment.CreatedAt, DateTimeKind.Utc),
            IsRead = n.IsRead,
            ProductId = n.Comment.ProductId,
            BuyerAvatarUrl = n.Comment.User.ProfileImagePath == null ? null : Url.Action("GetProfileImage", "Profile", new{username = n.Comment.User.Username,version = "1.0"})
        }).ToList();

        foreach (var notification in notifications)
        {
            notification.IsRead = true;
        }

        await _context.SaveChangesAsync();

        return Ok(response);
    }
}
