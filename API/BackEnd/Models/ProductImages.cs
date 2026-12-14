using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("ProductImages")]

public class ProductImages
{
    [Key][Column("image_id", TypeName = "int")][Required] public int ImageId { get; set; }
    [Column("image_path", TypeName = "varchar(255)")][Required][MaxLength(255)] public string ImagePath { get; set; }
    [Column("product_id", TypeName = "int")][Required] public int ProductId { get; set; }

    public Products Product { get; set; }
}