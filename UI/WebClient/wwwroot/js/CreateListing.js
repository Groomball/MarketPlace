const API_BASE_URL = "https://localhost:7244/api/v1";
const token = sessionStorage.getItem("authToken");

const createListingForm = document.getElementById("createListingForm");
const itemNameInput = document.getElementById("itemName");
const priceInput = document.getElementById("price");
const descriptionInput = document.getElementById("description");

const imagesContainer = document.getElementById("imagesContainer");
const imagesInput = document.getElementById("imagesInput");
const addPhotoButton = document.getElementById("addPhotoButton");
const createListingButton = document.getElementById("createListingButton");

const imageError = document.getElementById("imageError");
const nameError = document.getElementById("nameError");
const priceError = document.getElementById("priceError");
const descriptionError = document.getElementById("descriptionError");

const popupOverlay = document.getElementById("popupOverlay");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");
const popupCloseButton = document.getElementById("popupCloseButton");

let newImages = [];


function initializePage() {
    if (!token) {
        showPopup("Login Required", "Please log in first.", function () {
            window.location.href = "/Login";
        });

        return;
    }

    displayImages();
}


function setError(errorElement, message) {
    errorElement.textContent = message;
}


function clearError(errorElement) {
    errorElement.textContent = "";
}


function clearAllErrors() {
    clearError(imageError);
    clearError(nameError);
    clearError(priceError);
    clearError(descriptionError);
}


function validateName() {
    const name = itemNameInput.value.trim();

    if (!name) {
        setError(nameError, "Product name is required.");
        return false;
    }

    if (name.length > 100) {
        setError(nameError, "Product name cannot exceed 100 characters.");
        return false;
    }

    clearError(nameError);
    return true;
}


function validatePrice() {
    const priceValue = priceInput.value.trim();
    const price = Number(priceValue);

    if (!priceValue || !Number.isFinite(price) || price <= 0) {
        setError(priceError, "Price must be greater than zero.");
        return false;
    }

    clearError(priceError);
    return true;
}


function validateDescription() {
    const description = descriptionInput.value.trim();

    if (!description) {
        setError(descriptionError, "Description is required.");
        return false;
    }

    if (description.length > 2000) {
        setError(descriptionError, "Description cannot exceed 2000 characters.");
        return false;
    }

    clearError(descriptionError);
    return true;
}


function validateImages() {
    if (newImages.length < 1 || newImages.length > 10) {
        setError(imageError, "A product must have between 1 and 10 images.");
        return false;
    }

    clearError(imageError);
    return true;
}


function displayImages() {
    imagesContainer.innerHTML = "";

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
        removeButton.setAttribute("aria-label", "Remove image");

        removeButton.addEventListener("click", function () {
            removeImage(index);
        });

        imageItem.appendChild(img);
        imageItem.appendChild(removeButton);

        imagesContainer.appendChild(imageItem);
    });

    addPhotoButton.hidden = newImages.length >= 10;
}


function removeImage(index) {
    if (index < 0 || index >= newImages.length) {
        return;
    }

    URL.revokeObjectURL(newImages[index].previewUrl);

    newImages.splice(index, 1);

    displayImages();

    if (newImages.length >= 1) {
        clearError(imageError);
    }
}


addPhotoButton.addEventListener("click", function () {
    imagesInput.click();
});


imagesInput.addEventListener("change", function () {
    const selectedFiles = Array.from(imagesInput.files);

    if (newImages.length + selectedFiles.length > 10) {
        setError(imageError, "A product can have a maximum of 10 images.");
        imagesInput.value = "";
        return;
    }

    const invalidMessages = [];

    for (const file of selectedFiles) {
        const extension = file.name.split(".").pop().toLowerCase();

        if (!["jpg", "jpeg", "png"].includes(extension)) {
            invalidMessages.push(`${file.name}: Only JPG, JPEG, and PNG are allowed.`);
            continue;
        }

        if (file.size <= 0) {
            invalidMessages.push(`${file.name}: The image cannot be empty.`);
            continue;
        }

        if (file.size > 5 * 1024 * 1024) {
            invalidMessages.push(`${file.name}: Maximum file size is 5 MB.`);
            continue;
        }

        const previewUrl = URL.createObjectURL(file);

        newImages.push({
            file: file,
            previewUrl: previewUrl
        });
    }

    displayImages();

    imagesInput.value = "";

    if (invalidMessages.length > 0) {
        setError(imageError, invalidMessages.join(" "));
    } 
    else {
        clearError(imageError);
    }
});


itemNameInput.addEventListener("input", validateName);
priceInput.addEventListener("input", validatePrice);
descriptionInput.addEventListener("input", validateDescription);


createListingForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const isNameValid = validateName();
    const isPriceValid = validatePrice();
    const isDescriptionValid = validateDescription();
    const areImagesValid = validateImages();

    if (!isNameValid || !isPriceValid || !isDescriptionValid || !areImagesValid) {
        return;
    }

    const name = itemNameInput.value.trim();
    const price = Number(priceInput.value);
    const description = descriptionInput.value.trim();

    const formData = new FormData();

    formData.append("Name", name);
    formData.append("Price", price.toString());
    formData.append("Description", description);

    newImages.forEach(function (image) {
        formData.append("NewImages", image.file);
    });

    createListingButton.disabled = true;
    createListingButton.textContent = "Creating...";

    try {
        const response = await fetch(`${API_BASE_URL}/Products`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            if (response.status === 503 || response.status === 504) {
                throw new Error("UPLOAD_TIMEOUT");
            }

            throw new Error("SERVER_ERROR");
        }

        showPopup(
            "Success",
            "Your product has been successfully listed!",
            function () {
                window.location.href = "/Home#my-listings-title";
            }
        );

    } 
    catch (error) {
        console.error("Create listing error:", error);

        if (error.message === "UPLOAD_TIMEOUT" || error.name === "TypeError") {
            showPopup(
                "Connection Error",
                "Koneksi terputus saat mengunggah, silakan coba lagi."
            );
        } 
        else {
            showPopup(
                "Creation Failed",
                "Unable to create your listing. Please try again."
            );
        }

    } 
    finally {
        createListingButton.disabled = false;
        createListingButton.textContent = "Create Listing";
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
