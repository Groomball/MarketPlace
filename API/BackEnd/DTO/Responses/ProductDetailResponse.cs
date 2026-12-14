public class ProductDetailResponse
{
    public int ProductId { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Description { get; set; } = string.Empty;
    public bool Status { get; set; }
    public bool IsSeller { get; set; }
    public SellerDetailResponse Seller { get; set; } = new();
}