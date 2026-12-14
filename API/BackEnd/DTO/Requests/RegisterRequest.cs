using System.ComponentModel.DataAnnotations;

public class RegisterRequest
{
    [Required][MaxLength(50)]public string Username { get; set; } = string.Empty;
    [Required][MaxLength(100)] public string FirstName { get; set; } = string.Empty;
    [Required][MaxLength(100)] public string LastName { get; set; } = string.Empty;
    [Required][MaxLength(255)] public string Password { get; set; } = string.Empty;
    [Required] public DateOnly Birthdate { get; set; }
    [Required][MaxLength(10)] public string Gender { get; set; } = string.Empty;
    [Required][MaxLength(40)] public string PhoneNumber { get; set; } = string.Empty;
    [Required][MaxLength(500)] public string Address { get; set; } = string.Empty;

}