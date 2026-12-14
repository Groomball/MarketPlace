const API_BASE_URL = "https://localhost:7244/api/v1";
const token = sessionStorage.getItem("authToken");

const profileForm = document.getElementById("profileForm");
const usernameInput = document.getElementById("username");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const phoneNumberInput = document.getElementById("phoneNumber");
const addressInput = document.getElementById("address");

const profileImageInput = document.getElementById("profileImageInput");
const profileImagePreview = document.getElementById("profileImagePreview");
const profileImageFallback = document.getElementById("profileImageFallback");
const changePhotoButton = document.getElementById("changePhotoButton");

const profileImageError = document.getElementById("profileImageError");
const firstNameError = document.getElementById("firstNameError");
const phoneNumberError = document.getElementById("phoneNumberError");
const addressError = document.getElementById("addressError");

const changePasswordForm = document.getElementById("changePasswordForm");
const currentPasswordInput = document.getElementById("currentPassword");
const newPasswordInput = document.getElementById("newPassword");
const confirmNewPasswordInput = document.getElementById("confirmNewPassword");

const currentPasswordError = document.getElementById("currentPasswordError");
const newPasswordError = document.getElementById("newPasswordError");
const confirmNewPasswordError = document.getElementById("confirmNewPasswordError");

const popupOverlay = document.getElementById("popupOverlay");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");
const popupCloseButton = document.getElementById("popupCloseButton");

let selectedProfileImage = null;
let profileImagePreviewUrl = null;


function initializePage() {
    if (!token) {
        showPopup("Login Required", "Please log in first.", function () {
            window.location.href = "/Login";
        });
        return;
    }

    loadProfile();
}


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


function setError(errorElement, message) {
    errorElement.textContent = message;
}

function clearError(errorElement) {
    errorElement.textContent = "";
}

function clearProfileErrors() {
    clearError(profileImageError);
    clearError(firstNameError);
    clearError(phoneNumberError);
    clearError(addressError);
}

function clearPasswordErrors() {
    clearError(currentPasswordError);
    clearError(newPasswordError);
    clearError(confirmNewPasswordError);
}


async function loadProfile() {
    try {
        const response = await fetch(`${API_BASE_URL}/Profile`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            sessionStorage.removeItem("authToken");
            sessionStorage.removeItem("username");
            sessionStorage.removeItem("firstName");

            showPopup("Session Expired", "Please log in again.", function () {
                window.location.href = "/Login";
            });
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load your profile.");
        }

        const profile = await response.json();

        usernameInput.value = profile.username || "";
        firstNameInput.value = profile.firstName || "";
        lastNameInput.value = profile.lastName || "";
        phoneNumberInput.value = profile.phoneNumber || "";
        addressInput.value = profile.address || "";

        displayProfileImage(profile.profileImageUrl);

    } catch (error) {
        console.error("Load profile error:", error);

        showPopup(
            "Loading Failed",
            "Unable to load your profile. Please try again."
        );
    }
}


function displayProfileImage(imageUrl) {
    if (!imageUrl) {
        profileImagePreview.hidden = true;
        profileImageFallback.hidden = false;
        profileImagePreview.removeAttribute("src");
        return;
    }

    profileImagePreview.onload = function () {
        profileImagePreview.hidden = false;
        profileImageFallback.hidden = true;
    };

    profileImagePreview.onerror = function () {
        profileImagePreview.hidden = true;
        profileImageFallback.hidden = false;
    };

    profileImagePreview.src = new URL(imageUrl, API_BASE_URL).href;
}

changePhotoButton.addEventListener("click", function () {
    profileImageInput.click();
});

profileImageInput.addEventListener("change", function () {
    const file = profileImageInput.files[0];

    if (!file) {
        return;
    }

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["jpg", "jpeg", "png"].includes(extension)) {
        setError(profileImageError, "Only JPG, JPEG, and PNG images are allowed.");
        profileImageInput.value = "";
        return;
    }

    if (file.size <= 0) {
        setError(profileImageError, "The image cannot be empty.");
        profileImageInput.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        setError(profileImageError, "Profile image cannot exceed 2 MB.");
        profileImageInput.value = "";
        return;
    }

    clearError(profileImageError);

    selectedProfileImage = file;

    if (profileImagePreviewUrl) {
        URL.revokeObjectURL(profileImagePreviewUrl);
    }

    profileImagePreviewUrl = URL.createObjectURL(file);

    profileImagePreview.onload = function () {
        profileImagePreview.hidden = false;
        profileImageFallback.hidden = true;
    };

    profileImagePreview.onerror = function () {
        profileImagePreview.hidden = true;
        profileImageFallback.hidden = false;
    };

    profileImagePreview.src = profileImagePreviewUrl;
});

function validateFirstName() {
    const firstName = firstNameInput.value.trim();

    if (!firstName) {
        setError(firstNameError, "First name is required.");
        return false;
    }

    if (firstName.length > 100) {
        setError(firstNameError, "First name cannot exceed 100 characters.");
        return false;
    }

    clearError(firstNameError);
    return true;
}

function validatePhoneNumber() {
    const phoneNumber = phoneNumberInput.value.trim();

    if (!phoneNumber) {
        setError(phoneNumberError, "Phone number is required.");
        return false;
    }

    if (!/^\d+$/.test(phoneNumber)) {
        setError(phoneNumberError, "Phone number must contain digits only.");
        return false;
    }

    if (phoneNumber.length > 40) {
        setError(phoneNumberError, "Phone number cannot exceed 40 characters.");
        return false;
    }

    clearError(phoneNumberError);
    return true;
}

function validateAddress() {
    const address = addressInput.value.trim();

    if (!address) {
        setError(addressError, "Address is required.");
        return false;
    }

    if (address.length > 500) {
        setError(addressError, "Address cannot exceed 500 characters.");
        return false;
    }

    clearError(addressError);
    return true;
}


profileForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const isFirstNameValid = validateFirstName();
    const isPhoneNumberValid = validatePhoneNumber();
    const isAddressValid = validateAddress();

    if (!isFirstNameValid || !isPhoneNumberValid || !isAddressValid) {
        return;
    }

    const formData = new FormData();

    formData.append("FirstName", firstNameInput.value.trim());
    formData.append("LastName", lastNameInput.value.trim());
    formData.append("PhoneNumber", phoneNumberInput.value.trim());
    formData.append("Address", addressInput.value.trim());

    if (selectedProfileImage) {
        formData.append("ProfileImage", selectedProfileImage);
    }

    const saveButton = profileForm.querySelector(".profile-submit-button");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const response = await fetch(`${API_BASE_URL}/Profile`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            const errorMessage = await getApiErrorMessage(response);
            throw new Error(errorMessage);
        }

        sessionStorage.setItem("firstName", firstNameInput.value.trim());

        if (selectedProfileImage) {
            const reader = new FileReader();

            reader.onload = function () {
                const headerImage = document.getElementById("headerProfileImage");
                const headerFallback = document.getElementById("headerProfileFallback");

                if (headerImage && headerFallback) {
                    headerImage.onload = function () {
                        headerImage.hidden = false;
                        headerFallback.hidden = true;
                    };
                    headerImage.onerror = function () {
                        headerImage.hidden = true;
                        headerFallback.hidden = false;
                    };
                    headerImage.src = reader.result;
                }
            };

            reader.readAsDataURL(selectedProfileImage);
        }

        selectedProfileImage = null;
        profileImageInput.value = "";

        showPopup("Success", "Your profile has been successfully updated!");

    } catch (error) {
        console.error("Update profile error:", error);

        showPopup(
            "Update Failed",
            error.message || "Unable to update your profile. Please try again."
        );

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Profile Changes";
    }
});

function validateCurrentPassword() {
    if (!currentPasswordInput.value) {
        setError(currentPasswordError, "Current password is required.");
        return false;
    }

    clearError(currentPasswordError);
    return true;
}

function validateNewPassword() {
    if (!newPasswordInput.value) {
        setError(newPasswordError, "New password is required.");
        return false;
    }

    clearError(newPasswordError);
    return true;
}

function validateConfirmNewPassword() {
    if (!confirmNewPasswordInput.value) {
        setError(confirmNewPasswordError, "Please confirm your new password.");
        return false;
    }

    if (newPasswordInput.value !== confirmNewPasswordInput.value) {
        setError(confirmNewPasswordError, "Sandi baru tidak cocok.");
        return false;
    }

    clearError(confirmNewPasswordError);
    return true;
}

changePasswordForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const isCurrentPasswordValid = validateCurrentPassword();
    const isNewPasswordValid = validateNewPassword();
    const isConfirmPasswordValid = validateConfirmNewPassword();

    if (
        !isCurrentPasswordValid ||
        !isNewPasswordValid ||
        !isConfirmPasswordValid
    ) {
        return;
    }

    const passwordData = {
        currentPassword: currentPasswordInput.value,
        newPassword: newPasswordInput.value,
        confirmNewPassword: confirmNewPasswordInput.value
    };

    const updateButton = changePasswordForm.querySelector(".password-submit-button");

    updateButton.disabled = true;
    updateButton.textContent = "Updating...";

    try {
        const response = await fetch(`${API_BASE_URL}/Profile/change-password`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(passwordData)
        });

        if (!response.ok) {
            const errorMessage = await getApiErrorMessage(response);
            throw new Error(errorMessage);
        }

        changePasswordForm.reset();
        clearPasswordErrors();

        showPopup("Success", "Your password has been successfully updated!");

    } catch (error) {
        console.error("Change password error:", error);

        showPopup(
            "Password Update Failed",
            error.message || "Unable to update your password. Please try again."
        );

    } finally {
        updateButton.disabled = false;
        updateButton.textContent = "Update Password";
    }
});

async function getApiErrorMessage(response) {
    try {
        const data = await response.json();

        if (data.message) {
            return data.message;
        }

        if (data.title) {
            return data.title;
        }

        if (data.errors) {
            const errors = Object.values(data.errors).flat();

            if (errors.length > 0) {
                return errors.join(" ");
            }
        }

    } 
    catch (error) {
        // Response may not contain JSON
    }

    return "Something went wrong. Please try again.";
}

firstNameInput.addEventListener("input", validateFirstName);
phoneNumberInput.addEventListener("input", validatePhoneNumber);
addressInput.addEventListener("input", validateAddress);

currentPasswordInput.addEventListener("input", function () {
    clearError(currentPasswordError);
});

newPasswordInput.addEventListener("input", function () {
    clearError(newPasswordError);

    if (confirmNewPasswordInput.value) {
        validateConfirmNewPassword();
    }
});

confirmNewPasswordInput.addEventListener("input", validateConfirmNewPassword);

initializePage();
