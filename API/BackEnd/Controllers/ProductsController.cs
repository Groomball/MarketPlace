using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly MarketDbContext _context;
    private readonly IWebHostEnvironment _environment;
    private readonly ILogger<ProductsController> _logger;
    public ProductsController(MarketDbContext context, IWebHostEnvironment environment, ILogger<ProductsController> logger)
    {   
        _context = context;
        _environment = environment;
        _logger = logger;
    }

    [HttpGet("{productId:int}")]
    public async Task<IActionResult> GetProduct(int productId)
    {
        var product = await _context.Products.Include(p => p.User).FirstOrDefaultAsync(p => p.ProductId == productId);

        if (product == null || product.IsDeleted)
        {
            return NotFound("Can't find the specific product");
        }
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        bool isSeller = currentUsername != null && currentUsername == product.Username;

        if (!isSeller && !product.Status)
        {
            return NotFound("Can't find the specific product");
        }

        var seller = new SellerDetailResponse
        {
            Name = product.User.FirstName + " " + (product.User.LastName ?? ""),
            AvatarUrl = product.User.ProfileImagePath == null ? null: Url.Action("GetProfileImage", "Profile", new{username = product.User.Username, version = "1.0"}),
            LastLogin = product.User.LastLogin.HasValue ? DateTime.SpecifyKind(product.User.LastLogin.Value, DateTimeKind.Utc) : null,
        };

        var details = new ProductDetailResponse
        {
            ProductId = product.ProductId,
            Name = product.Name,
            Price = product.Price,
            Description = product.Description,
            Status = product.Status,
            Seller = seller,
            IsSeller = isSeller,
        };

        return Ok(details);
    }

    [Authorize]
    [HttpGet("seller")]
    public async Task<IActionResult> GetSellerProducts()
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }
        var products = await _context.Products.Where(p => currentUsername == p.Username && !p.IsDeleted).Select(p => new ProductResponse
        {
            ProductId = p.ProductId,
            Name = p.Name,
            Price = p.Price,
            Description = p.Description,
            Status = p.Status
        }).ToListAsync();

        return Ok(products);
    }

    [HttpGet("buyer")]
    public async Task<IActionResult> GetBuyerProducts()
    {
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var products = await _context.Products.Where(p => p.Status && !p.IsDeleted && p.Username != currentUsername).Select(p => new ProductResponse 
        {
            ProductId = p.ProductId,
            Name = p.Name,
            Price = p.Price,
            Description = p.Description,
            Status = p.Status
        }).ToListAsync();

        return Ok(products);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateProduct([FromForm] CreateProductRequest product)
    {
        if (product == null)
        {
            return BadRequest("Invalid create product request");
        }
        if (string.IsNullOrWhiteSpace(product.Name) || string.IsNullOrWhiteSpace(product.Description))
        {
            return BadRequest("Name and Description are required and cannot be empty or whitespace.");
        }

        var files = product.NewImages.ToList();

        if (files.Count < 1 || files.Count > 10)
        {
            return BadRequest("Images uploaded must be between 1 to 10");
        }

        if (files.Any(file => file.Length > 5 * 1024 * 1024)) // limit 5mb
        {
            return BadRequest("Each image must not exceed 5 MB");
        }

        if (files.Any(file => file.Length <= 0))
        {
            return BadRequest("Image cannot be empty");
        }

        foreach (var file in files)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (extension != ".jpg" && extension != ".jpeg" && extension != ".png")
            {
                return BadRequest("Invalid Extension, Use either jpg, jpeg, or png");
            }
        }

        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null) 
        {
            return Unauthorized("Your account is Unauthorized");
        }

        var newProduct = new Products
        {
            Name = product.Name,
            Price = product.Price,
            Description = product.Description,
            Username = currentUsername,
            Status = true,
            IsDeleted = false
        };
        _context.Products.Add(newProduct);


        var uploadFolder = Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "Uploads"));
        Directory.CreateDirectory(uploadFolder + Path.DirectorySeparatorChar + "Products"); // if the folder already exist nothing happens
        var savedFiles = new List<string>();

        try
        {
            foreach (var file in files)
            {
                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                var newName = Guid.NewGuid().ToString();
                var filePath = Path.GetFullPath(Path.Combine(uploadFolder, "Products", newName + extension));
                var relativeToRoot = Path.GetRelativePath(uploadFolder, filePath);
                if (relativeToRoot == ".." || relativeToRoot.StartsWith(".." + Path.DirectorySeparatorChar) || Path.IsPathRooted(relativeToRoot))
                {
                    throw new InvalidOperationException("Invalid image path");
                }
                savedFiles.Add(filePath);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }
                var image = new ProductImages
                {
                    ImagePath = "Products/" + newName + extension,
                    Product = newProduct
                };

                _context.ProductImages.Add(image);
            }
            await _context.SaveChangesAsync();
        }
        catch
        {
            foreach (var savedFile in savedFiles)
            {
                try
                {
                    if (System.IO.File.Exists(savedFile))
                    {
                        System.IO.File.Delete(savedFile);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to delete uploaded file: {FilePath}", savedFile);
                }
            }
            throw;
        }

        return CreatedAtAction( nameof(GetProduct), new { productId = newProduct.ProductId, version = "1.0" }, new ProductResponse
            {
                ProductId = newProduct.ProductId,
                Name = newProduct.Name,
                Price = newProduct.Price,
                Description = newProduct.Description,
                Status = newProduct.Status
            }
        );
    }

    [Authorize]
    [HttpPut("{productId:int}")]
    public async Task<IActionResult> UpdateProduct(int productId, [FromForm] EditProductRequest product)
    {
        if (product == null)
        {
            return BadRequest("Invalid edit product request");
        }

        if (string.IsNullOrWhiteSpace(product.Name) || string.IsNullOrWhiteSpace(product.Description))
        {
            return BadRequest("Name and Description are required and cannot be empty or whitespace.");
        }

        var updatesProduct = await _context.Products.FindAsync(productId);

        if (updatesProduct == null || updatesProduct.IsDeleted || !updatesProduct.Status)
        {
            return NotFound("Can't find the specific product");
        }

        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }
        if (currentUsername != updatesProduct.Username)
        {
            return Forbid();
        }

        var knownImageIDs = await _context.ProductImages.Where(i => productId == i.ProductId).Select(i => i.ImageId).ToListAsync();
        if (product.ExistingImageIds.Any(id => !knownImageIDs.Contains(id)))
        {
            return BadRequest("Invalid image ID submitted");
        }

        if (product.NewImages.Any(file => file.Length > 5 * 1024 * 1024)) // limit 5mb
        {
            return BadRequest("Each image must not exceed 5 MB");
        }

        if (product.ExistingImageIds.Distinct().Count() != product.ExistingImageIds.Count)
        {
            return BadRequest("Duplicate image IDs are not allowed");
        }

        if (product.NewImages.Any(file => file.Length <= 0))
        {
            return BadRequest("Image cannot be empty");
        }

        var finalImageCount = product.ExistingImageIds.Count + product.NewImages.Count;
        if (finalImageCount > 10 || finalImageCount < 1)
        {
            return BadRequest("A product must have between 1 and 10 images");
        }

        foreach (var file in product.NewImages)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (extension != ".jpg" && extension != ".jpeg" && extension != ".png")
            {
                return BadRequest("Invalid Extension, Use either jpg, jpeg, or png");
            }
        }


        updatesProduct.Name = product.Name;
        updatesProduct.Price = product.Price;
        updatesProduct.Description = product.Description;

        var removeExisting = await _context.ProductImages.Where(i => i.ProductId == productId && !product.ExistingImageIds.Contains(i.ImageId)).ToListAsync();
        _context.ProductImages.RemoveRange(removeExisting);

        var uploadFolder = Path.GetFullPath(Path.Combine(_environment.ContentRootPath, "Uploads"));
        Directory.CreateDirectory(uploadFolder + Path.DirectorySeparatorChar + "Products"); // if the folder already exist nothing happens
        var newFiles = new List<string>();

        try
        {

            foreach (var file in product.NewImages)
            {
                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                var newName = Guid.NewGuid().ToString();
                var filePath = Path.GetFullPath(Path.Combine(uploadFolder, "Products", newName + extension));
                var relativeToRoot = Path.GetRelativePath(uploadFolder, filePath);
                if (relativeToRoot == ".." || relativeToRoot.StartsWith(".." + Path.DirectorySeparatorChar) || Path.IsPathRooted(relativeToRoot))
                {
                    throw new InvalidOperationException("Invalid image path");
                }
                newFiles.Add(filePath);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }
                var image = new ProductImages
                {
                    ImagePath = "Products/" + newName + extension,
                    ProductId = productId,
                };

                _context.ProductImages.Add(image);
            }
            await _context.SaveChangesAsync();
        }
        catch
        {
            foreach (var newFile in newFiles)
            {
                try
                {
                    if (System.IO.File.Exists(newFile))
                    {
                        System.IO.File.Delete(newFile);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to delete uploaded file: {FilePath}", newFile);
                }
            }
            throw;
        }

        foreach (var removal in removeExisting)
        {
            var relativePath = removal.ImagePath.Replace('/', Path.DirectorySeparatorChar);
            var filePath = Path.Combine(_environment.ContentRootPath, "Uploads", relativePath);

            try
            {
                if (System.IO.File.Exists(filePath))
                {
                    System.IO.File.Delete(filePath);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete old file: {FilePath}", filePath);
            }
        }

        return Ok(new ProductResponse
        {
            ProductId = updatesProduct.ProductId,
            Name = updatesProduct.Name,
            Price = updatesProduct.Price,
            Description = updatesProduct.Description,
            Status = updatesProduct.Status
        });
    }

    [Authorize]
    [HttpPut("{productId:int}/sold")]
    public async Task<IActionResult> SoldProduct(int productId)
    {
        var sold = await _context.Products.FindAsync(productId);
        if (sold == null || sold.IsDeleted || !sold.Status)
        {
            return NotFound("Can't find the specific product");
        }
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }
        if (currentUsername != sold.Username)
        {
            return Forbid();
        }

        sold.Status = false;

        await _context.SaveChangesAsync();
        return Ok(new ProductResponse
        {
            ProductId = sold.ProductId,
            Name = sold.Name,
            Price = sold.Price,
            Description = sold.Description,
            Status = sold.Status
        });
    }

    [Authorize]
    [HttpDelete("{productId:int}/delete")]
    public async Task<IActionResult> DeleteProduct(int productId)
    {
        var deleted = await _context.Products.FindAsync(productId);
        if (deleted == null || deleted.IsDeleted)
        {
            return NotFound("Can't find the specific product");
        }
        var currentUsername = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentUsername == null)
        {
            return Unauthorized("Your account is Unauthorized");
        }
        if (currentUsername != deleted.Username)
        {
            return Forbid();
        }

        deleted.IsDeleted = true;

        await _context.SaveChangesAsync();
        return NoContent();
    }
}