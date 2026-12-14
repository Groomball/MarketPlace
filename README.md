# Marketplace

A marketplace web application developed using ASP.NET Core .NET 8.

## Features

- User registration and login with JWT authentication.
- Browse and search marketplace products.
- Create, edit, and delete product listings.
- Upload and manage product images.
- Mark products as sold.
- Comment on products and receive notifications.
- Update user profiles and passwords.

## Technologies

- C# and ASP.NET Core .NET 8
- ASP.NET Core Razor Pages
- ASP.NET Core Web API
- Entity Framework Core
- Microsoft SQL Server
- HTML, CSS, and JavaScript
- JWT Authentication

## Getting Started

### Requirements

- Visual Studio 2022
- .NET 8 SDK
- SQL Server Express
- SQL Server Management Studio (SSMS)

### 1. Database Setup

1. Open SQL Server Management Studio.
2. Open the `Queries.sql` file.
3. Execute the script to create the `MarketDB` database and insert the sample data.

The default SQL Server connection is:

```text
Server: .\SQLEXPRESS
Database: MarketDB
```

If your SQL Server instance is different, update the connection string in `appsettings.json`.

### 2. Configure JWT Secret

1. Open `MarketPlace.slnx` in Visual Studio.
2. Find the `BackEnd` project in Solution Explorer.
3. Right-click `BackEnd` and select **Manage User Secrets**.
4. Add the following configuration to `secrets.json`:

```json
{
  "Jwt": {
    "SecretKey": "YOUR_BASE64_ENCODED_SECRET_KEY"
  }
}
```

5. Replace the placeholder with your own Base64-encoded secret containing at least 32 random bytes.

**Note:** Do not upload or share your JWT secret.

### 3. Run the Application

1. Open `MarketPlace.slnx` in Visual Studio.
2. Set both `BackEnd` and `WebClient` as startup projects.
3. Make sure the database and JWT secret are configured.
4. Press **F5** to run the application.

The application should open at:

- **Frontend:** https://localhost:7297/Login
- **Backend:** https://localhost:7244
- **Swagger:** https://localhost:7244/swagger

## Demo Accounts

All sample accounts use the following password:

**Password:** `Test1234!`

| Username |
|---|
| `steven_alokie25` |
| `alex_b` |
| `jane_s` |
| `john_doe` |
| `seller_iphone` |
| `seller_yamaha` |
| `seller_lotto` |

You can also create a new account through the registration page.

## Additional Notes

- The frontend communicates with the backend through REST API requests.
- The backend handles business logic, authentication, and database operations.
- Product and profile images are stored by the backend.
- Make sure the required sample images are available when running the seeded database.
- Demo accounts are intended for testing purposes only.

---