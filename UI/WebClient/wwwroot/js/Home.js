const API_BASE_URL = "https://localhost:7244/api/v1";
const PLACEHOLDER_IMAGE = "/images/product-placeholder.jpg";

const idrFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});

const PRODUCTS_PER_PAGE = 4;
const MAX_PRODUCTS = 30;

let myListingsData = [];
let marketplaceData = [];

let myListingsCurrentPage = 1;
let marketplaceCurrentPage = 1;

async function getApiData(url, token = null) {
    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        method: "GET",
        headers: headers
    });

    if (!response.ok) {
        const errorMessage = await response.text();
        throw new Error(errorMessage || "Unable to retrieve data");
    }

    return await response.json();
}

async function loadImageAsBlob(imageUrl) {
    const token = sessionStorage.getItem("authToken");

    const response = await fetch(imageUrl, {
        method: "GET",
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
    });

    if (!response.ok) {
        throw new Error("Failed to load product image.");
    }

    const imageBlob = await response.blob();

    return URL.createObjectURL(imageBlob);
}

async function displayProducts(products, containerId, token) {
    const container = document.getElementById(containerId);

    container.innerHTML = "";

    for (const product of products) {
        const card = document.createElement("div");
        card.className = containerId === "marketplaceGrid" ? "listing-card marketplace-card" : "listing-card";
        card.dataset.productName = product.name.toLowerCase();
        card.addEventListener("click", function () {window.location.href = `/ProductDetail?id=${product.productId}`;});

        let images = [];

        try {
            images = await getApiData(
                `${API_BASE_URL}/ProductImages/product/${product.productId}`,
                token
            );
        } 
        catch (error) {
            console.error(
                `Failed to load images for product ${product.productId}:`,
                error
            );
        }

        const productImage = document.createElement("img");

        productImage.className = "listing-card-image";
        productImage.alt = product.name;

        if (images && images.length > 0) {
            try {
                const imageUrl = new URL(images[0].imageUrl, API_BASE_URL).href;

                productImage.src = await loadImageAsBlob(imageUrl);
            }
            catch (error) {
                console.error(
                    `Failed to load image for product ${product.productId}:`,
                    error
                );

                productImage.src = PLACEHOLDER_IMAGE;
            }
        }
        else {
            productImage.src = PLACEHOLDER_IMAGE;
        }

        card.appendChild(productImage);

        const productName = document.createElement("h2");
        productName.textContent = product.name;

        const productPrice = document.createElement("p");
        productPrice.className = "price-text";
        productPrice.textContent = idrFormatter.format(Number(product.price));

        card.appendChild(productName);
        card.appendChild(productPrice);

        container.appendChild(card);
    }
}

async function renderProductSection(products, inputId, gridId, paginationId, currentPage, updatePage, token) {
    const searchInput = document.getElementById(inputId);
    const pagination = document.getElementById(paginationId);

    const searchText = searchInput.value.trim().toLowerCase();

    const filteredProducts = products.filter(product => product.name.toLowerCase().includes(searchText));

    const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);

    if (totalPages === 0) {
        currentPage = 1;
    } 
    else if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    updatePage(currentPage);

    const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
    const endIndex = startIndex + PRODUCTS_PER_PAGE;

    const productsToDisplay = filteredProducts.slice(startIndex, endIndex);

    await displayProducts(productsToDisplay, gridId, token);

    pagination.innerHTML = "";
    if (totalPages === 0) return;

    const previousButton = document.createElement("button");
    previousButton.textContent = "« Previous";
    previousButton.type = "button";
    previousButton.disabled = currentPage === 1;

    previousButton.addEventListener("click", () => {
        renderProductSection(products, inputId, gridId, paginationId, currentPage - 1, updatePage, token);
    });

    pagination.appendChild(previousButton);

    for (let page = 1; page <= totalPages; page++) {
        const pageButton = document.createElement("button");

        pageButton.textContent = page;
        pageButton.type = "button";

        if (page === currentPage) {
            pageButton.classList.add("active");
        }

        pageButton.addEventListener("click", () => {
            updatePage(page);
            renderProductSection(products, inputId, gridId, paginationId, page, updatePage, token);
        });

        pagination.appendChild(pageButton);
    }

    const nextButton = document.createElement("button");
    nextButton.textContent = "Next »";
    nextButton.type = "button";
    nextButton.disabled = currentPage === totalPages;

    nextButton.addEventListener("click", () => {
        updatePage(currentPage + 1);
        renderProductSection(products, inputId, gridId, paginationId, currentPage + 1, updatePage, token);
    });

    pagination.appendChild(nextButton);
}

async function loadHomeProducts() {
    const token = sessionStorage.getItem("authToken");

    if (!token) {
        window.location.href = "/Login";
        return;
    }

    try {
        const myListings = await getApiData(
            `${API_BASE_URL}/Products/seller`,
            token
        );

        const marketplaceProducts = await getApiData(
            `${API_BASE_URL}/Products/buyer`,
            token
        );
        
        myListingsData = myListings.sort((a, b) => b.productId - a.productId).slice(0, MAX_PRODUCTS);

        marketplaceData = marketplaceProducts.sort((a, b) => b.productId - a.productId).slice(0, MAX_PRODUCTS);

       await renderProductSection(
            myListingsData,
            "myListingsSearch",
            "myListingsGrid",
            "myListingsPagination",
            myListingsCurrentPage,
            page => myListingsCurrentPage = page,
            token
        );

        await renderProductSection(
            marketplaceData,
            "marketplaceSearch",
            "marketplaceGrid",
            "marketplacePagination",
            marketplaceCurrentPage,
            page => marketplaceCurrentPage = page,
            token
        );
    } 
    catch (error) {
        console.error("Error loading products:", error);
    }
}


function setupSearch(inputId, gridId, paginationId, dataType) {
    const searchInput = document.getElementById(inputId);

    searchInput.addEventListener("input", async function () {
        const token = sessionStorage.getItem("authToken");

        if (dataType === "myListings") {
            myListingsCurrentPage = 1;

            await renderProductSection(
                myListingsData,
                inputId,
                gridId,
                paginationId,
                myListingsCurrentPage,
                page => myListingsCurrentPage = page,
                token
            );
        } 
        else {
            marketplaceCurrentPage = 1;

            await renderProductSection(
                marketplaceData,
                inputId,
                gridId,
                paginationId,
                marketplaceCurrentPage,
                page => marketplaceCurrentPage = page,
                token
            );
        }
    });
}

loadHomeProducts();

setupSearch(
    "myListingsSearch",
    "myListingsGrid",
    "myListingsPagination",
    "myListings"
);

setupSearch(
    "marketplaceSearch",
    "marketplaceGrid",
    "marketplacePagination",
    "marketplace"
);