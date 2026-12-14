	Create Database MarketDB;
	GO

	Use MarketDB;
	GO

	Create table [User](
		[username] varchar(50) primary key not null,
		[first_name] varchar(100) not null,
		[last_name] varchar(100) null,
		[password_hash] varchar(255) not null,
		[birthdate] date not null,
		[gender] varchar(10) not null,
		[phone_number] varchar(40) not null,
		[address] varchar(500) not null,
		[profile_image_path] varchar(255) null,
		[last_login] datetime2 null,
		constraint [age_gap] check ([birthdate] <= DATEADD(YEAR, -13, CAST(GETDATE() AS DATE)))
	);

	Create table [Products](
		[product_id] int IDENTITY(1,1) primary key not null,
		[name] varchar(100) not null,
		[price] DECIMAL(18,2) not null,
		[description] varchar(2000) not null,
		[status] bit not null default 1, -- 1 = selling, 0 = sold
		[is_deleted] bit NOT NULL default 0, -- 1 = deleted, 0 = not deleted
		[username] varchar(50) not null,
		foreign key ([username]) references [User]([username]),
		constraint [positive_price] check ([price] > 0)
	);

	Create table [ProductImages](
		[image_id] int IDENTITY(1,1) primary key not null,
		[image_path] varchar(255) not null,
		[product_id] int not null,
		foreign key ([product_id]) references [Products]([product_id]) on delete cascade
	);

	Create table [Comments](
		[comment_id] int IDENTITY(1,1) primary key not null,
		[comment_text] varchar(500) not null,
		[created_at] datetime2 not null default sysdatetime(),
		[username] varchar(50) not null, -- buyer's comment
		[product_id] int not null,
		foreign key ([username]) references [User]([username]),
		foreign key ([product_id]) references [Products]([product_id]) on delete cascade
	);

	Create table [Notifications](
		[notification_id] int IDENTITY(1,1) primary key not null,
		[username] varchar(50) not null, -- seller
		[comment_id] int not null unique,
		[is_read] bit not null default 0, -- 0 = unread, 1 = read
		foreign key ([username]) references [User]([username]),
		foreign key ([comment_id]) references [Comments]([comment_id]) on delete cascade
	);


	-- =========================================
	-- 1. USERS
	-- =========================================

	INSERT INTO [User] (username, first_name, last_name, password_hash, birthdate, gender, phone_number, address, profile_image_path, last_login)
	VALUES
		('steven_alokie25', 'Steven', null, 'AQAAAAIAAYagAAAAED1cIN+ptHSlnpp1TasmB/WhqWLgDRb3wbk5kC1A5Mi9ileCO9WOfvehjPffiw8+5Q==', '2002-05-14', 'Male', '081234567890', 'Jl. Daan mogot Blok G No.77', 'Profiles/steven.png', DATEADD(HOUR, -2, SYSUTCDATETIME())),
		('alex_b', 'Alex', 'B', 'AQAAAAIAAYagAAAAEPLMGGQfpJPSUyrVAOKouGFi6pOfBPue9hrLs1+x/DTFq+jgokxPyvg1t3u1Dgk2wQ==', '2001-08-20', 'Male', '081234567891', 'Jl. Thamrin No. 20, Jakarta', 'Profiles/alex.jpg', DATEADD(HOUR, -5, SYSUTCDATETIME())),
		('jane_s', 'Jane', 'S', 'AQAAAAIAAYagAAAAECQgHZtBDEm2TOFPvChWEKaMNHcbUp7NqQDX+uJQVVCdbNukE8XXj1Vn5IoY1/nhFA==', '2003-02-11', 'Female', '081234567892', 'Jl. Kemang No. 15, Jakarta', null, DATEADD(DAY, -1, SYSUTCDATETIME())),
		('john_doe', 'John', 'Doe', 'AQAAAAIAAYagAAAAEECul6RmQA42go0Qs2DHlBMJ+DRF3JV7xj0i75Ii+0GtBvHvKNdymv5Q6l7xTE6hsg==', '2000-11-25', 'Male', '081234567893', 'Jl. Gatot Subroto No. 5, Jakarta', 'Profiles/john.jpg', DATEADD(DAY, -2, SYSUTCDATETIME())),
		('seller_iphone', 'Michael', 'Tan', 'AQAAAAIAAYagAAAAEAMSIQQcioIeBkbskPvgSxXOVtosq7Z/vREi6qZwZf8j1S48p7x4GrsxQMlP9EKpxA==', '1999-04-18', 'Male', '081234567894', 'Jl. Diponegoro No. 8, Bandung', null, DATEADD(HOUR, -8, SYSUTCDATETIME())),
		('seller_yamaha', 'David', 'Wijaya', 'AQAAAAIAAYagAAAAEMf3q/9K7qtDd/3leoq/cLm6yWZlah9hTKmYB1aZwpVQDN93mo5YxxR9/V1+ampZ7w==', '1998-09-03', 'Male', '081234567895', 'Jl. Asia Afrika No. 12, Bandung', 'Profiles/david.jpg', DATEADD(DAY, -3, SYSUTCDATETIME())),
		('seller_lotto', 'Sarah', 'Putri', 'AQAAAAIAAYagAAAAECBewhZVKD2FCQ9pDNEz8P4LXjmTea+ykZIoezOGE6xkvIchud6Bf43sXavAaTQrqA==', '2002-12-09', 'Female', '081234567896', 'Jl. Pahlawan No. 7, Surabaya', null, DATEADD(HOUR, -12, SYSUTCDATETIME()));

	GO

	-- =========================================
	-- 2. PRODUCTS
	-- =========================================

	INSERT INTO [Products] (name, price, description, username)
	VALUES
		('Raket Padel Hirostar Alien Pro', 2500000, 'Raket padel Hirostar Alien Pro untuk pemain agresif. Kondisi bekas pakai, masih bagus dan terawat.', 'steven_alokie25'),
		('Raket Padel Metalbone CTRL 3.4 2025', 3500000, 'Raket padel Metalbone CTRL 3.4 2025. Cocok untuk pemain yang mengutamakan kontrol dan presisi.', 'steven_alokie25'),
		('Crocs Classic Clog', 300000, 'Crocs Classic Clog dengan desain nyaman dan ringan. Cocok digunakan sehari-hari.', 'john_doe'),
		('iPhone 15 1TB',18000000,'iPhone 15 dengan kapasitas penyimpanan 1TB. Kondisi baik dan berfungsi normal.','seller_iphone'),
		('Yamaha R6 2012',100000000,'Yamaha R6 tahun 2012. Kondisi terawat, cocok untuk penggemar motor sport.','seller_yamaha'),
		('Sepatu Tennis Lotto',1500000,'Sepatu tenis Lotto dengan desain sporty. Nyaman digunakan untuk latihan dan pertandingan.','seller_lotto'),
		('Mechanical Keyboard Keychron K2', 850000, 'Mechanical keyboard Keychron K2 dengan switch tactile. Kondisi bekas pakai, semua tombol berfungsi normal.', 'alex_b'),
		('Monitor LG UltraGear 24 Inch', 1800000, 'Monitor gaming LG UltraGear 24 inch dengan refresh rate tinggi. Kondisi masih bagus dan layar normal.', 'alex_b'),
		('Lampu Meja Minimalis LED', 175000, 'Lampu meja LED minimalis dengan tingkat kecerahan yang dapat diatur. Cocok untuk belajar dan bekerja.', 'jane_s'),
		('Novel Harry Potter Collection', 450000, 'Koleksi novel Harry Potter lengkap. Buku dalam kondisi baik dan cocok untuk kolektor.', 'jane_s'),
		('Tas Backpack Eiger', 350000, 'Tas backpack Eiger untuk kegiatan sehari-hari dan traveling. Resleting dan seluruh bagian masih berfungsi.', 'john_doe'),
		('Headphone Sony WH-CH720N', 1200000, 'Headphone Sony dengan fitur noise cancelling. Suara jernih dan kondisi masih terawat.', 'john_doe'),
		('Canon EOS M50 Mark II', 6500000, 'Kamera mirrorless Canon EOS M50 Mark II. Cocok untuk fotografi dan pembuatan konten.', 'seller_iphone'),
		('Helm Full Face KYT R10', 750000, 'Helm full face KYT R10 dengan kondisi baik. Bagian visor dan pengunci masih berfungsi normal.', 'seller_yamaha');

	GO

	-- =========================================
	-- 3. PRODUCT IMAGES
	-- =========================================

	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES 
    ('Products/hirostar_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Raket Padel Hirostar Alien Pro' AND username = 'steven_alokie25')),
    ('Products/hirostar_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Raket Padel Hirostar Alien Pro' AND username = 'steven_alokie25')),
	('Products/hirostar_3.jpg', (SELECT product_id FROM [Products] WHERE name = 'Raket Padel Hirostar Alien Pro' AND username = 'steven_alokie25'));

	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/metalbone_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Raket Padel Metalbone CTRL 3.4 2025' AND username = 'steven_alokie25';

	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/crocs_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Crocs Classic Clog' AND username = 'john_doe';

	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/iphone_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'iPhone 15 1TB' AND username = 'seller_iphone')),
	('Products/iphone_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'iPhone 15 1TB' AND username = 'seller_iphone'));

	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/yamaha_4.jpg', (SELECT product_id FROM [Products] WHERE name = 'Yamaha R6 2012' AND username = 'seller_yamaha')),
	('Products/yamaha_3.jpg', (SELECT product_id FROM [Products] WHERE name = 'Yamaha R6 2012' AND username = 'seller_yamaha')),
	('Products/yamaha_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Yamaha R6 2012' AND username = 'seller_yamaha')),
	('Products/yamaha_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Yamaha R6 2012' AND username = 'seller_yamaha'));

	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/lotto_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Sepatu Tennis Lotto' AND username = 'seller_lotto';
	
	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/Keychron_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Mechanical Keyboard Keychron K2' AND username = 'alex_b')),
	('Products/Keychron_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Mechanical Keyboard Keychron K2' AND username = 'alex_b'));
	
	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/ultragear_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Monitor LG UltraGear 24 Inch' AND username = 'alex_b')),
	('Products/ultragear_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Monitor LG UltraGear 24 Inch' AND username = 'alex_b')),
	('Products/ultragear_3.jpg', (SELECT product_id FROM [Products] WHERE name = 'Monitor LG UltraGear 24 Inch' AND username = 'alex_b'));
	
	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/lampu_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Lampu Meja Minimalis LED' AND username = 'jane_s';
	
	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/potter_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Novel Harry Potter Collection' AND username = 'jane_s')),
	('Products/potter_2.jpeg', (SELECT product_id FROM [Products] WHERE name = 'Novel Harry Potter Collection' AND username = 'jane_s')),
	('Products/potter_3.jpg', (SELECT product_id FROM [Products] WHERE name = 'Novel Harry Potter Collection' AND username = 'jane_s'));
	
	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/eiger_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Tas Backpack Eiger' AND username = 'john_doe';
	
	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/sony_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Headphone Sony WH-CH720N' AND username = 'john_doe')),
	('Products/sony_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Headphone Sony WH-CH720N' AND username = 'john_doe')),
	('Products/sony_3.jpg', (SELECT product_id FROM [Products] WHERE name = 'Headphone Sony WH-CH720N' AND username = 'john_doe')),
	('Products/sony_4.jpg', (SELECT product_id FROM [Products] WHERE name = 'Headphone Sony WH-CH720N' AND username = 'john_doe'));
	
	INSERT INTO [ProductImages] (image_path, product_id)
	VALUES
	('Products/canon_1.jpg', (SELECT product_id FROM [Products] WHERE name = 'Canon EOS M50 Mark II' AND username = 'seller_iphone')),
	('Products/canon_2.jpg', (SELECT product_id FROM [Products] WHERE name = 'Canon EOS M50 Mark II' AND username = 'seller_iphone'));
	
	INSERT INTO [ProductImages] (image_path, product_id)
	SELECT 'Products/helm_1.jpg', product_id
	FROM [Products]
	WHERE name = 'Helm Full Face KYT R10' AND username = 'seller_yamaha';

	GO

	-- =========================================
	-- 4. COMMENTS
	-- =========================================

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Can the price be negotiated to 2000k? I want to buy the racket.', 'alex_b', product_id
	FROM [Products]
	WHERE name = 'Raket Padel Hirostar Alien Pro' AND username = 'steven_alokie25';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Halo, apakah barang ini masih ada? Saya butuh secepatnya. Tolong kabari ya, terima kasih banyak!', 'jane_s', product_id
	FROM [Products]
	WHERE name = 'Raket Padel Hirostar Alien Pro' AND username = 'steven_alokie25';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Informasi lebih dalam bisa ketemu saya di syahdan', 'john_doe', product_id
	FROM [Products]
	WHERE name = 'Crocs Classic Clog' AND username = 'john_doe';
	
	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah keyboard ini masih tersedia? Saya tertarik untuk membelinya.', 'steven_alokie25', product_id
	FROM [Products]
	WHERE name = 'Mechanical Keyboard Keychron K2' AND username = 'alex_b';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah switch keyboard-nya masih original?', 'jane_s', product_id
	FROM [Products]
	WHERE name = 'Mechanical Keyboard Keychron K2' AND username = 'alex_b';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Boleh tahu apakah ada dead pixel pada monitornya?', 'john_doe', product_id
	FROM [Products]
	WHERE name = 'Monitor LG UltraGear 24 Inch' AND username = 'alex_b';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah tingkat kecerahannya bisa diatur?', 'steven_alokie25', product_id
	FROM [Products]
	WHERE name = 'Lampu Meja Minimalis LED' AND username = 'jane_s';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Halo kak, apakah bisa COD di sekitar Jakarta?', 'alex_b', product_id
	FROM [Products]
	WHERE name = 'Lampu Meja Minimalis LED' AND username = 'jane_s';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah semua bukunya masih dalam kondisi bagus?', 'seller_iphone', product_id
	FROM [Products]
	WHERE name = 'Novel Harry Potter Collection' AND username = 'jane_s';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Berapa liter kapasitas tasnya kak?', 'jane_s', product_id
	FROM [Products]
	WHERE name = 'Tas Backpack Eiger' AND username = 'john_doe';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah ada kerusakan pada bagian resleting?', 'seller_yamaha', product_id
	FROM [Products]
	WHERE name = 'Tas Backpack Eiger' AND username = 'john_doe';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah fitur noise cancelling masih berfungsi dengan baik?', 'steven_alokie25', product_id
	FROM [Products]
	WHERE name = 'Headphone Sony WH-CH720N' AND username = 'john_doe';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Apakah kamera sudah termasuk lensa bawaan?', 'alex_b', product_id
	FROM [Products]
	WHERE name = 'Canon EOS M50 Mark II' AND username = 'seller_iphone';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Bisa minta contoh hasil foto dari kamera ini?', 'john_doe', product_id
	FROM [Products]
	WHERE name = 'Canon EOS M50 Mark II' AND username = 'seller_iphone';

	INSERT INTO [Comments] (comment_text, username, product_id)
	SELECT 'Ukuran helmnya berapa ya kak?', 'steven_alokie25', product_id
	FROM [Products]
	WHERE name = 'Helm Full Face KYT R10' AND username = 'seller_yamaha';


	-- =========================================
	-- 5. NOTIFICATIONS
	-- =========================================

	-- Notifications are addressed to the product's seller
	-- The seller username is retrieved from Products

	INSERT INTO [Notifications] (username, comment_id)
	SELECT p.username, c.comment_id
	FROM [Comments] c
	INNER JOIN [Products] p ON c.product_id = p.product_id
	WHERE c.username <> p.username
	AND c.comment_text IN (
		'Can the price be negotiated to 2000k? I want to buy the racket.',
		'Halo, apakah barang ini masih ada? Saya butuh secepatnya. Tolong kabari ya, terima kasih banyak!',
		'Apakah keyboard ini masih tersedia? Saya tertarik untuk membelinya.',
		'Apakah switch keyboard-nya masih original?',
		'Boleh tahu apakah ada dead pixel pada monitornya?',
		'Apakah tingkat kecerahannya bisa diatur?',
		'Halo kak, apakah bisa COD di sekitar Jakarta?',
		'Apakah semua bukunya masih dalam kondisi bagus?',
		'Berapa liter kapasitas tasnya kak?',
		'Apakah ada kerusakan pada bagian resleting?',
		'Apakah fitur noise cancelling masih berfungsi dengan baik?',
		'Apakah kamera sudah termasuk lensa bawaan?',
		'Bisa minta contoh hasil foto dari kamera ini?',
		'Ukuran helmnya berapa ya kak?'
	);

	GO
