
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly MarketDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<ProfileController> _logger;

    public ProfileController(MarketDbContext context, IPasswordHasher<User> passwordHasher, IWebHostEnvironment environment, ILogger<ProfileController> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _environment = environment;
        _logger = logger;
    }

    [Authorize]
    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }

        var user = await _context.User.FindAsync(currentUsername);

        if (user == null)
        {
            return NotFound("User not found");
        }

        var response = new ProfileResponse
        {
            Username = user.Username,
            FirstName = user.FirstName,
            LastName = user.LastName,
            PhoneNumber = user.PhoneNumber,
            Address = user.Address,
            ProfileImageUrl = user.ProfileImagePath == null ? null : Url.Action(nameof(GetProfileImage), new { username = user.Username, version = "1.0" })
        };

        return Ok(response);
    }


    [Authorize]
    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromForm] ProfileRequest profile)
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }

        var user = await _context.User.FindAsync(currentUsername);

        if (user == null)
        {
            return NotFound("User not found");
        }

        if (string.IsNullOrWhiteSpace(profile.FirstName) || string.IsNullOrWhiteSpace(profile.PhoneNumber) || string.IsNullOrWhiteSpace(profile.Address))
        {
            return BadRequest("Required profile fields cannot be empty");
        }

        if (!profile.PhoneNumber.All(char.IsDigit))
        {
            return BadRequest("Phone number must contain digits only");
        }

        string? savedFile = null;
        string? oldImagePath = user.ProfileImagePath;

        if (profile.ProfileImage != null)
        {
            var file = profile.ProfileImage;

            if (file.Length <= 0 || file.Length > 2 * 1024 * 1024)
            {
                return BadRequest("Profile image must be between 1 byte and 2 MB");
            }

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (extension != ".jpg" && extension != ".jpeg" && extension != ".png")
            {
                return BadRequest("Invalid Extension, Use either jpg, jpeg, or png");
            }

            var uploadFolder = Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "Uploads"));
            var profileFolder = Path.Combine(uploadFolder, "Profiles");
            Directory.CreateDirectory(profileFolder);
            var newName = Guid.NewGuid().ToString() + extension;
            var filePath = Path.GetFullPath(Path.Combine(profileFolder, newName));
            var relativeToRoot = Path.GetRelativePath(uploadFolder, filePath);

            if (relativeToRoot == ".." || relativeToRoot.StartsWith(".." + Path.DirectorySeparatorChar) || Path.IsPathRooted(relativeToRoot))
            {
                return BadRequest("Invalid image path");
            }

            savedFile = filePath;

            try
            {
                using (var stream = new FileStream(filePath, FileMode.CreateNew))
                {
                    await file.CopyToAsync(stream);
                }

                user.ProfileImagePath = "Profiles/" + newName;
            }
            catch
            {
                if (savedFile != null && System.IO.File.Exists(savedFile))
                {
                    try
                    {
                        System.IO.File.Delete(savedFile);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to delete uploaded profile image");
                    }
                }

                throw;
            }
        }

        user.FirstName = profile.FirstName;
        user.LastName = profile.LastName;
        user.PhoneNumber = profile.PhoneNumber;
        user.Address = profile.Address;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch
        {
            if (savedFile != null && System.IO.File.Exists(savedFile))
            {
                try
                {
                    System.IO.File.Delete(savedFile);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to delete uploaded profile image");
                }
            }

            throw;
        }

        if (savedFile != null && oldImagePath != null && TryResolveProfileImagePath(oldImagePath, out var oldFilePath))
        {
            try
            {
                if (System.IO.File.Exists(oldFilePath))
                {
                    System.IO.File.Delete(oldFilePath);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete old profile image");
            }
        }

        return Ok("Profile updated successfully");
    }


    [Authorize]
    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] PasswordChangeRequest request)
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }

        var user = await _context.User.FindAsync(currentUsername);

        if (user == null)
        {
            return NotFound("User not found");
        }

        var checkPassword = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);

        if (checkPassword == PasswordVerificationResult.Failed)
        {
            return BadRequest("Current password is incorrect");
        }

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        await _context.SaveChangesAsync();

        return Ok("Password changed successfully");
    }


    [HttpGet("image/{username}")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetProfileImage(string username)
    {
        var user = await _context.User.FindAsync(username);

        if (user == null || user.ProfileImagePath == null)
        {
            return NotFound("Profile image not found");
        }

        if (!TryResolveProfileImagePath(user.ProfileImagePath, out var filePath))
        {
            return BadRequest("Invalid image path");
        }

        if (!System.IO.File.Exists(filePath))
        {
            return NotFound("Profile image not found");
        }

        var extension = Path.GetExtension(filePath).ToLowerInvariant();

        string contentType = extension switch
        {
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            _ => ""
        };

        if (contentType == "")
        {
            return BadRequest("Invalid image extension");
        }

        return PhysicalFile(filePath, contentType);
    }


    private bool TryResolveProfileImagePath(string relativePath, out string filePath)
    {
        var uploadsRoot = Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "Uploads"));
        relativePath = relativePath.Replace('/', Path.DirectorySeparatorChar).Replace('\\', Path.DirectorySeparatorChar);
        filePath = Path.GetFullPath(Path.Combine(uploadsRoot, relativePath));
        var relativeToRoot = Path.GetRelativePath(uploadsRoot, filePath);

        if (relativeToRoot == ".." || relativeToRoot.StartsWith(".." + Path.DirectorySeparatorChar) || Path.IsPathRooted(relativeToRoot))
        {
            return false;
        }

        return true;
    }
}
