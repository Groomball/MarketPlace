using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("User")]
public class User
{
    [Key] [Column("username", TypeName = "varchar(50)")] [Required] [MaxLength(50)] public string Username {  get; set; }
    [Required] [Column("first_name", TypeName = "varchar(100)")][MaxLength(100)] public string FirstName { get; set; }
    [Column("last_name", TypeName = "varchar(100)")] [MaxLength(100)] public string? LastName { get; set; }
    [Required] [Column("password_hash", TypeName = "varchar(255)")] [MaxLength(255)] public string PasswordHash {  get; set; }
    [Required] [Column("birthdate", TypeName = "date")] public DateOnly Birthdate { get; set; }
    [Required] [Column("gender", TypeName = "varchar(10)")] [MaxLength(10)] public string Gender { get; set; }
    [Required] [Column("phone_number", TypeName = "varchar(40)")] [MaxLength(40)] public string PhoneNumber {  get; set; }
    [Required] [Column("address", TypeName = "varchar(500)")] [MaxLength(500)] public string Address {  get; set; }
    [Column("profile_image_path", TypeName = "varchar(255)")] [MaxLength(255)] public string? ProfileImagePath { get; set; }
    [Column("last_login", TypeName = "datetime2")] public DateTime? LastLogin { get; set; }

    public ICollection<Products> Products { get; set; } = new List<Products>();
}