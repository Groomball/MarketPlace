using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/[controller]")]

public class ProductImagesController : ControllerBase
{
    private readonly MarketDbContext _context;
    private readonly IWebHostEnvironment _environment;

    public ProductImagesController(MarketDbContext context, IWebHostEnvironment environment)
    {
        _context = context;
        _environment = environment;
    }

    [HttpGet("{imageId:int}")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetImage(int imageId)
    {
        var image = await _context.ProductImages.FindAsync(imageId);

        if (image == null)
        {
            return NotFound();
        }

        var product = await _context.Products.FindAsync(image.ProductId);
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

        var relativePath = image.ImagePath.Replace('/', Path.DirectorySeparatorChar);
        var uploadsRoot = Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "Uploads"));
        var filePath = Path.GetFullPath(Path.Combine(uploadsRoot, relativePath));
        var relativeToRoot = Path.GetRelativePath(uploadsRoot, filePath);

        if (relativeToRoot == ".." || relativeToRoot.StartsWith(".." + Path.DirectorySeparatorChar) || Path.IsPathRooted(relativeToRoot))
        {
            return BadRequest("Invalid image path");
        }


        if (!System.IO.File.Exists(filePath)) 
        {
            return NotFound();
        }

        var extension = Path.GetExtension(image.ImagePath).ToLowerInvariant();

        if (extension != ".jpg" && extension != ".jpeg" && extension != ".png")
        {
            return BadRequest("Invalid Extension, Use either jpg, jpeg, or png");
        }

        string contentType;

        if (extension == ".png")
        {
            contentType = "image/png";
        }
        else
        {
            contentType = "image/jpeg"; // jpg and jpeg same MIME type
        }

        return PhysicalFile(filePath, contentType);
    }

    [HttpGet("product/{productId:int}")]
    public async Task<IActionResult> GetImages(int productId)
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

        var images = await _context.ProductImages.Where(i => i.ProductId == productId).Select(i => new
        {
            imageId = i.ImageId,
            imageUrl = Url.Action(nameof(GetImage), new { imageId = i.ImageId, version = "1.0" })
        }).ToListAsync();

        return Ok(images);
    }
}
