using Asp.Versioning;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

[ApiController]
[ApiVersion(1.0)]
[Route("api/v{version:apiVersion}/[controller]")]
public class AuthController : ControllerBase
{
    private readonly MarketDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthController(MarketDbContext context, IPasswordHasher<User> passwordHasher, IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register( RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.FirstName) || string.IsNullOrWhiteSpace(request.LastName) || string.IsNullOrWhiteSpace(request.Password) || string.IsNullOrWhiteSpace(request.Gender) || string.IsNullOrWhiteSpace(request.PhoneNumber) || string.IsNullOrWhiteSpace(request.Address))
        {
            return BadRequest("All fields are required and cannot be empty or whitespace.");
        }

        request.Username = request.Username.Trim();

        if (await _context.User.AnyAsync(u => u.Username == request.Username))
        {
            return BadRequest("Username already taken");
        }

        DateOnly today = DateOnly.FromDateTime(DateTime.Today);
        DateOnly checkDate = today.AddYears(-13);
        if (request.Birthdate == DateOnly.MinValue || request.Birthdate > checkDate) 
        {
            return BadRequest("You must be at least 13 years old");
        }

        if (!request.PhoneNumber.All(char.IsDigit))
        {
            return BadRequest("Phone number must contain digits only.");
        }

        request.FirstName = request.FirstName.Trim();
        request.LastName = request.LastName.Trim();
        request.PhoneNumber = request.PhoneNumber.Trim();
        request.Address = request.Address.Trim();

        var newUser = new User
        {
            Username = request.Username,
            FirstName = request.FirstName,
            LastName = request.LastName,
            Birthdate = request.Birthdate,
            Gender = request.Gender,
            PhoneNumber = request.PhoneNumber,
            Address = request.Address
        };

        newUser.PasswordHash = _passwordHasher.HashPassword(newUser, request.Password);

        _context.User.Add(newUser);
        await _context.SaveChangesAsync();

        return Ok("Registration Successful");

    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var checkData = await _context.User.FindAsync(request.Username);
        if (checkData == null)
        {
            return Unauthorized("Username atau password salah");
        }

        var checkPass = _passwordHasher.VerifyHashedPassword(checkData, checkData.PasswordHash, request.Password);

        if (checkPass == PasswordVerificationResult.Failed)
        {
            return Unauthorized("Username atau password salah");
        }

        if (checkPass == PasswordVerificationResult.SuccessRehashNeeded)
        {
            checkData.PasswordHash = _passwordHasher.HashPassword(checkData, request.Password);
        }

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, checkData.Username),
            new Claim(ClaimTypes.Name, checkData.FirstName)
        };

        var key = new SymmetricSecurityKey(Convert.FromBase64String(_configuration["Jwt:SecretKey"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(1),
            signingCredentials: credentials
        );

        var tokenHandler = new JwtSecurityTokenHandler();
        var tokenString = tokenHandler.WriteToken(token);

        checkData.LastLogin = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new LoginResponse
        {
            Token = tokenString,
            FirstName = checkData.FirstName,
            Username = checkData.Username,
        });
    }
}
