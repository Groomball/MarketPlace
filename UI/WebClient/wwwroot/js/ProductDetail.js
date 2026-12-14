const API_BASE_URL = "https://localhost:7244/api/v1";
const PLACEHOLDER_IMAGE = "/images/product-placeholder.jpg";

const token = sessionStorage.getItem("authToken");

// Get the product ID from the URL (/ProductDetail?id=5 as an example)
const urlParameters = new URLSearchParams(window.location.search);
const productId = urlParameters.get("id");

const backButton = document.getElementById("backButton");
const editProductButton = document.getElementById("editProductButton");
const markSoldButton = document.getElementById("markSoldButton");
const deleteProductButton = document.getElementById("deleteProductButton");

const mainProductImage = document.getElementById("mainProductImage");
const productThumbnails = document.getElementById("productThumbnails");

const productTitle = document.getElementById("product-title");
const productPrice = document.getElementById("product-price");
const productDescription = document.getElementById("product-description");
const sellerAvatarFallback = document.getElementById("sellerAvatarFallback");

const sellerCard = document.getElementById("sellerCard");
const sellerAvatar = document.getElementById("sellerAvatar");
const sellerName = document.getElementById("sellerName");
const sellerActivity = document.getElementById("sellerActivity");
const sellerActions = document.getElementById("sellerActions");

const commentInput = document.getElementById("comment-input");
const commentSubmitButton = document.getElementById("commentSubmitButton");

const commentForm = document.getElementById("commentForm");
const commentList = document.getElementById("commentList");
const commentError = document.getElementById("commentError");

const idrFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});


if (!token) {
    window.location.href = "/Login";
} else if (!productId || !Number.isInteger(Number(productId)) || Number(productId) <= 0) {
    alert("Invalid product ID.");
    window.location.href = "/Home";
} else {
    loadProductDetails();
}

if (editProductButton) {
    editProductButton.addEventListener("click", function () {
        window.location.href = `/EditProductDetail?id=${productId}`;
    });
}

commentForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    commentError.textContent = "";

    const commentText = commentInput.value.trim();

    if (commentText === "") {
        commentError.textContent = "Komentar tidak boleh kosong";
        return;
    }

    commentSubmitButton.disabled = true;

    try {
        const response = await fetch(
            `${API_BASE_URL}/Comments/product/${productId}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    commentText: commentText
                })
            }
        );

        if (!response.ok) {
            const errorMessage = await response.text();
            throw new Error(errorMessage);
        }

        commentInput.value = "";

        await loadProductComments();

    } 
    catch (error) {
        console.error("Comment submission error:", error);
        commentError.textContent = error.message || "Failed to submit comment.";
    }
    finally {
        commentSubmitButton.disabled = false;
    }
});

markSoldButton.addEventListener("click", async function () {

    const confirmation = confirm("Are you sure you want to mark this product as sold?");

    if (!confirmation) {
        return;
    }

    markSoldButton.disabled = true;

    try {
        const response = await fetch(
            `${API_BASE_URL}/Products/${productId}/sold`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            const errorMessage = await response.text();
            throw new Error(errorMessage);
        }

        alert("Product successfully marked as sold!");
        window.location.href = "/Home#my-listings-title";

    }
    catch (error) {
        console.error("Mark as sold error:", error);
        alert(error.message || "Failed to mark product as sold.");
    }
    finally {
        markSoldButton.disabled = false;
    }
});

deleteProductButton.addEventListener("click", async function () {

    const confirmation = confirm("Are you sure you want to delete this product?");

    if (!confirmation) {
        return;
    }

    deleteProductButton.disabled = true;

    try {
        const response = await fetch(
            `${API_BASE_URL}/Products/${productId}/delete`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            const errorMessage = await response.text();
            throw new Error(errorMessage);
        }

        alert("Product successfully deleted!");
        window.location.href = "/Home#my-listings-title";

    }
    catch (error) {
        console.error("Delete product error:", error);
        alert(error.message || "Failed to delete product.");
    }
    finally {
        deleteProductButton.disabled = false;
    }
});


async function loadProductDetails() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/Products/${productId}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Failed to load product details.");
        }

        const product = await response.json();

        displayProductDetails(product);
        displayUserInterface(product.isSeller);
        markSoldButton.disabled = !product.status;
        markSoldButton.textContent = product.status ? "Mark as Sold" : "Sold";

    } 
    catch (error) {
        console.error("Product detail error:", error);
        alert("Unable to load product details. Please try again.");
        window.location.href = '/Home#marketplace-title'; 
        return;
    }

    try {
        await loadProductImages();
    } 
    catch (error) {
        console.error("Product image error:", error);
    }

    try {
        await loadProductComments();
    } 
    catch (error) {
        console.error("Comment loading error:", error);
        commentError.textContent = "Unable to load comments.";
    }
}


function displayProductDetails(product) {
    productTitle.textContent = product.name;
    productPrice.textContent = idrFormatter.format(Number(product.price));
    productDescription.textContent = product.description;

    if (product.seller) {
        sellerName.textContent = product.seller.name ?? "";
        if (product.seller.lastLogin) {
            sellerActivity.textContent = formatLastActive(product.seller.lastLogin);
        } 
        else {
            sellerActivity.textContent = "Last active: Unknown";
        }

        if (product.seller.avatarUrl) {
            sellerAvatar.onload = function () {
                sellerAvatar.hidden = false;
                sellerAvatarFallback.hidden = true;
            };

            sellerAvatar.onerror = function () {
                sellerAvatar.hidden = true;
                sellerAvatarFallback.hidden = false;
            };

            sellerAvatar.src = new URL(
                product.seller.avatarUrl,
                API_BASE_URL
            ).href;

        } 
        else {
            sellerAvatar.hidden = true;
            sellerAvatarFallback.hidden = false;
        }
    }
    else {
        sellerName.textContent = "Unknown Seller";
        sellerActivity.textContent = "Last active: Unknown";
        sellerAvatar.hidden = true;
        sellerAvatarFallback.hidden = false;
    }
}


function displayUserInterface(isSeller) {

    editProductButton.hidden = !isSeller;

    if (isSeller) {
        sellerCard.hidden = isSeller;
        sellerActions.hidden = !isSeller;

        backButton.href = "/Home#my-listings-title";
        backButton.textContent = "← Back to My Listings";

        commentInput.placeholder = "Reply to a comment...";
        commentSubmitButton.textContent = "Reply";


    } 
    else {
        sellerCard.hidden = false;
        sellerActions.hidden = true;

        backButton.href = "/Home#marketplace-title";
        backButton.textContent = "← Back to Marketplace";

        commentInput.placeholder = "Ask a question about this item...";
        commentSubmitButton.textContent = "Post";
    }
}


async function loadProductImages() {
    const response = await fetch(
        `${API_BASE_URL}/ProductImages/product/${productId}`,
        {
            method: "GET",
            headers: {"Authorization": `Bearer ${token}`}
        }
    );

    if (!response.ok) {
        throw new Error("Failed to load product images.");
    }

    const images = await response.json();

    productThumbnails.innerHTML = "";

    if (!images || images.length === 0) {
        mainProductImage.src = PLACEHOLDER_IMAGE;
        return;
    }

    try {
        const firstImageUrl = new URL(images[0].imageUrl, API_BASE_URL).href;
        const authenticatedImage = await loadImageAsBlob(firstImageUrl);

        setMainProductImage(authenticatedImage);
    }
    catch (error) {
        console.error("Main image loading error:", error);
        mainProductImage.src = PLACEHOLDER_IMAGE;
    }

    for (const image of images) {
        const thumbnailButton = document.createElement("button");
        thumbnailButton.type = "button";
        thumbnailButton.classList.add("product-thumbnail");

        const thumbnailImage = document.createElement("img");
        thumbnailImage.alt = "Product thumbnail";

        try {
            const imageUrl = new URL(image.imageUrl, API_BASE_URL).href;
            const authenticatedImage = await loadImageAsBlob(imageUrl);

            thumbnailImage.src = authenticatedImage;
        }
        catch (error) {
            console.error("Thumbnail loading error:", error);
            thumbnailImage.src = PLACEHOLDER_IMAGE;
        }

        thumbnailButton.appendChild(thumbnailImage);

        thumbnailButton.addEventListener("click", function () {
            setMainProductImage(thumbnailImage.src);
        });

        productThumbnails.appendChild(thumbnailButton);
    }
}


async function loadProductComments() {
    const response = await fetch(
        `${API_BASE_URL}/Comments/product/${productId}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Failed to load comments.");
    }

    const comments = await response.json();

    commentError.textContent = "";

    displayComments(comments);
}


function displayComments(comments) {
    commentList.innerHTML = "";

    comments.forEach(function (comment) {
        const commentElement = document.createElement("p");
        commentElement.classList.add("comment");

        const usernameElement = document.createElement("strong");
        usernameElement.textContent = comment.username + (comment.isSeller ? " (Seller)" : "") + ": ";

        const textElement = document.createTextNode(comment.commentText);

        commentElement.appendChild(usernameElement);
        commentElement.appendChild(textElement);

        commentList.appendChild(commentElement);
    });
}

function formatLastActive(lastLogin) {

    const loginDate = new Date(lastLogin);

    if (Number.isNaN(loginDate.getTime())) {
        return "Last active: Unknown";
    }

    const secondsAgo = Math.floor(
        (Date.now() - loginDate.getTime()) / 1000
    );

    if (secondsAgo < 0 || secondsAgo < 60) {
        return "Last active: Just now";
    }

    const minutesAgo = Math.floor(secondsAgo / 60);

    if (minutesAgo < 60) {
        return `Last active ${minutesAgo} minute${minutesAgo === 1 ? "" : "s"} ago`;
    }

    const hoursAgo = Math.floor(minutesAgo / 60);

    if (hoursAgo < 24) {
        return `Last active ${hoursAgo} hour${hoursAgo === 1 ? "" : "s"} ago`;
    }

    const daysAgo = Math.floor(hoursAgo / 24);

    return `Last active ${daysAgo} day${daysAgo === 1 ? "" : "s"} ago`;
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

function setMainProductImage(imageUrl) {
    mainProductImage.onerror = function () {
        mainProductImage.onerror = null;
        mainProductImage.src = PLACEHOLDER_IMAGE;
    };

    mainProductImage.src = imageUrl;
}