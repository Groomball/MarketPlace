using System.ComponentModel.DataAnnotations;

public class EditProductRequest
{
    [Required][MaxLength(100)]public string Name { get; set; } = string.Empty;
    [Required][Range(0.01, double.MaxValue)] public decimal Price { get; set; }
    [Required][MaxLength(2000)]public string Description { get; set; } = string.Empty;
    public List<int> ExistingImageIds { get; set; } = new List<int>();
    public List<IFormFile> NewImages { get; set; } = new List<IFormFile>();
}