const API_BASE_URL = "https://localhost:7244/api/v1";
const token = sessionStorage.getItem("authToken");

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

const PLACEHOLDER_IMAGE = "/images/product-placeholder.jpg";

const editProductForm = document.getElementById("editProductForm");
const itemNameInput = document.getElementById("itemName");
const priceInput = document.getElementById("price");
const descriptionInput = document.getElementById("description");

const existingImagesContainer = document.getElementById("existingImagesContainer");
const newImagesInput = document.getElementById("newImagesInput");
const addPhotoButton = document.getElementById("addPhotoButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const saveChangesButton = document.getElementById("saveChangesButton");

const popupOverlay = document.getElementById("popupOverlay");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");
const popupCloseButton = document.getElementById("popupCloseButton");

let existingImages = [];
let newImages = [];

async function initializePage() {
    if (!token) {
        showPopup("Login Required", "Please log in first.", function () {
            window.location.href = "/Login";
        });
        return;
    }

    if (!productId || !Number.isInteger(Number(productId)) || Number(productId) <= 0) {
        showPopup("Invalid Product", "Invalid product ID.", function () {
            window.location.href = "/Home";
        });
        return;
    }

    cancelEditButton.href = `/ProductDetail?id=${productId}`;

    await loadProductDetails();
}

async function loadProductDetails() {
    try {
        const productResponse = await fetch(
            `${API_BASE_URL}/Products/${productId}`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!productResponse.ok) {
            if (productResponse.status === 401) {
                sessionStorage.removeItem("authToken");
                showPopup("Session Expired", "Your session has expired. Please log in again.", function () {
                    window.location.href = "/Login";
                });
                return;
            }

            throw new Error(await productResponse.text());
        }

        const product = await productResponse.json();

        if (!product.isSeller) {
            showPopup("Access Denied", "You are not authorized to edit this product.", function () {
                window.location.href = "/Home";
            });
            return;
        }

        if (!product.status) {
            showPopup(
                "Product Unavailable",
                "Sold products cannot be edited.",
                function () {
                    window.location.href = `/ProductDetail?id=${productId}`;
                }
            );
            return;
        }

        itemNameInput.value = product.name;
        priceInput.value = product.price;
        descriptionInput.value = product.description;

        await loadExistingImages();

    } catch (error) {
        console.error("Load product error:", error);
        showPopup("Loading Error", "Unable to load product information. Please try again.", function () {
        window.location.href = "/Home";
        });
    }
}


async function loadExistingImages() {
    const response = await fetch(
        `${API_BASE_URL}/ProductImages/product/${productId}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        throw new Error("Unable to retrieve product images.");
    }

    const images = await response.json();

    existingImages = [];

    for (const image of images) {

        const existingImage = {
            imageId: image.imageId,
            previewUrl: PLACEHOLDER_IMAGE,
            isObjectUrl: false
        };

        existingImages.push(existingImage);

        try {
            const imageUrl = new URL(image.imageUrl, API_BASE_URL + "/").href;
            const previewUrl = await loadImageAsBlob(imageUrl);

            existingImage.previewUrl = previewUrl;
            existingImage.isObjectUrl = true;

        } catch (error) {
            console.error("Image loading error:", error);
        }
    }

    displayImages();
}


async function loadImageAsBlob(imageUrl) {
    const response = await fetch(imageUrl, {
        method: "GET"
    });

    if (!response.ok) {
        throw new Error("Failed to load product image.");
    }

    const imageBlob = await response.blob();
    return URL.createObjectURL(imageBlob);
}

function displayImages() {
    existingImagesContainer.innerHTML = "";

    existingImages.forEach(function (image) {
        const imageItem = document.createElement("div");
        imageItem.className = "product-image-item";

        const img = document.createElement("img");
        img.src = image.previewUrl;
        img.alt = "Existing product image";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-image-button";
        removeButton.textContent = "X";
        removeButton.setAttribute("aria-label", "Remove image");

        removeButton.addEventListener("click", function () {
            removeExistingImage(image.imageId);
        });

        imageItem.appendChild(img);
        imageItem.appendChild(removeButton);

        existingImagesContainer.appendChild(imageItem);
    });

    newImages.forEach(function (image, index) {
        const imageItem = document.createElement("div");
        imageItem.className = "product-image-item";

        const img = document.createElement("img");
        img.src = image.previewUrl;
        img.alt = "New product image";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-image-button";
        removeButton.textContent = "X";
        removeButton.setAttribute("aria-label", "Remove new image");

        removeButton.addEventListener("click", function () {
            removeNewImage(index);
        });

        imageItem.appendChild(img);
        imageItem.appendChild(removeButton);

        existingImagesContainer.appendChild(imageItem);
    });

    const totalImages = existingImages.length + newImages.length;
    addPhotoButton.hidden = totalImages >= 10;
}

function removeExistingImage(imageId) {
    const imageIndex = existingImages.findIndex(
        image => image.imageId === imageId
    );

    if (imageIndex === -1) {
        return;
    }

    if (existingImages[imageIndex].isObjectUrl) {
        URL.revokeObjectURL(existingImages[imageIndex].previewUrl);
    }

    existingImages.splice(imageIndex, 1);

    displayImages();
}


function removeNewImage(index) {
    if (index < 0 || index >= newImages.length) {
        return;
    }

    URL.revokeObjectURL(newImages[index].previewUrl);

    newImages.splice(index, 1);

    displayImages();
}

addPhotoButton.addEventListener("click", function () {
    newImagesInput.click();
});

newImagesInput.addEventListener("change", function () {
    const selectedFiles = Array.from(newImagesInput.files);

    const currentTotal = existingImages.length + newImages.length;

    if (currentTotal + selectedFiles.length > 10) {
        showPopup("Image Limit", "A product can have a maximum of 10 images.");
        newImagesInput.value = "";
        return;
    }

    for (const file of selectedFiles) {
        const extension = file.name.split(".").pop().toLowerCase();

        if (!["jpg", "jpeg", "png"].includes(extension)) {
            showPopup("Invalid File", "Only JPG, JPEG, and PNG images are allowed.");
            continue;
        }

        if (file.size <= 0) {
            showPopup("Invalid File", "An image cannot be empty.");
            continue;
        }

        if (file.size > 5 * 1024 * 1024) {
            showPopup("File Too Large", "Each image must not exceed 5 MB.");
            continue;
        }

        const previewUrl = URL.createObjectURL(file);

        newImages.push({
            file: file,
            previewUrl: previewUrl
        });
    }

    displayImages();

    newImagesInput.value = "";
});

// Save product changes
editProductForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = itemNameInput.value.trim();
    const price = Number(priceInput.value);
    const description = descriptionInput.value.trim();

    if (!name || !description) {
        showPopup("Validation Error", "Name and description are required.");
        return;
    }

    if (name.length > 100) {
        showPopup("Validation Error", "Product name cannot exceed 100 characters.");
        return;
    }

    if (description.length > 2000) {
        showPopup("Validation Error", "Description cannot exceed 2000 characters.");
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        showPopup("Invalid Price", "Price must be greater than zero.");
        return;
    }

    const totalImages = existingImages.length + newImages.length;

    if (totalImages < 1 || totalImages > 10) {
        showPopup("Image Limit", "A product must have between 1 and 10 images.");
        return;
    }

    const formData = new FormData();

    formData.append("Name", name);
    formData.append("Price", price.toString());
    formData.append("Description", description);

    existingImages.forEach(function (image) {
        formData.append("ExistingImageIds", image.imageId);
    });


    newImages.forEach(function (image) {
        formData.append("NewImages", image.file);
    });

    saveChangesButton.disabled = true;
    saveChangesButton.textContent = "Saving...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/Products/${productId}`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData
            }
        );

        if (!response.ok) {
            const errorMessage = await response.text();
            throw new Error(errorMessage || "Failed to update product.");
        }

        showPopup(
            "Success",
            "Product successfully updated!",
            function () {
                window.location.href = `/ProductDetail?id=${productId}`;
            }
        );

    } catch (error) {
        console.error("Update product error:", error);
        showPopup("Update Failed", "Unable to update product. Please try again.");
    } finally {
        saveChangesButton.disabled = false;
        saveChangesButton.textContent = "Save Changes";
    }
});

function showPopup(title, message, onClose = null) {
    popupTitle.textContent = title;
    popupMessage.textContent = message;

    popupOverlay.hidden = false;

    popupCloseButton.onclick = function () {
        popupOverlay.hidden = true;

        if (onClose) {
            onClose();
        }
    };
}

initializePage();
