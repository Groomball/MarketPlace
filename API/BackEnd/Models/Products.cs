using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("Products")]
public class Products
{
    [Key][Column("product_id", TypeName = "int")][Required] public int ProductId { get; set; }
    [Column("name", TypeName = "varchar(100)")][Required][MaxLength(100)] public string Name { get; set; }
    [Column("price", TypeName = "DECIMAL(18,2)")][Required][Range(0.01, double.MaxValue)] public decimal Price { get; set; }
    [Column("description", TypeName = "varchar(2000)")][Required][MaxLength(2000)] public string Description { get; set; }
    [Column("status", TypeName = "bit")][Required] public bool Status { get; set; }
    [Column("is_deleted", TypeName = "bit")][Required] public bool IsDeleted { get; set; }
    [Column("username", TypeName = "varchar(50)")][Required][MaxLength(50)] public string Username { get; set; }

    public User User { get; set; }

    public ICollection<ProductImages> ProductImages { get; set; } = new List<ProductImages>();

    public ICollection<Comments> Comments { get; set; } = new List<Comments>();


}