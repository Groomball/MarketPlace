using System.ComponentModel.DataAnnotations;

public class ProfileRequest
{
    [Required][MaxLength(100)] public string FirstName { get; set; } = string.Empty;
    [MaxLength(100)] public string? LastName { get; set; } = string.Empty;
    [Required][MaxLength(40)] public string PhoneNumber { get; set; } = string.Empty;
    [Required][MaxLength(500)] public string Address { get; set; } = string.Empty;
    public IFormFile? ProfileImage { get; set; }
}