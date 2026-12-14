using System.ComponentModel.DataAnnotations;

public class PasswordChangeRequest
{
    [Required][MaxLength(255)] public string CurrentPassword {  get; set; } = string.Empty;
    [Required][MaxLength(255)] public string NewPassword { get; set; } = string.Empty;
    [Required][MaxLength(255)][Compare(nameof(NewPassword), ErrorMessage = "Sandi baru tidak cocok")] public string ConfirmNewPassword { get; set; } = string.Empty;
}