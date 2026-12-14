const API_BASE_URL = "https://localhost:7244/api/v1";

const registerForm = document.getElementById("registerForm");

const usernameInput = document.getElementById("username");
const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const birthDateInput = document.getElementById("birthDate");
const genderInput = document.getElementById("gender");
const phoneNumberInput = document.getElementById("phoneNumber");
const addressInput = document.getElementById("address");


const usernameError = document.getElementById("usernameError");
const firstNameError = document.getElementById("firstNameError");
const lastNameError = document.getElementById("lastNameError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");
const birthDateError = document.getElementById("birthDateError");
const genderError = document.getElementById("genderError");
const phoneNumberError = document.getElementById("phoneNumberError");
const addressError = document.getElementById("addressError");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    usernameError.textContent = "";
    firstNameError.textContent = "";
    lastNameError.textContent = "";
    passwordError.textContent = "";
    confirmPasswordError.textContent = "";
    birthDateError.textContent = "";
    genderError.textContent = "";
    phoneNumberError.textContent = "";
    addressError.textContent = "";

    const username = usernameInput.value.trim();
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const birthDate = birthDateInput.value;
    const gender = genderInput.value;
    const phoneNumber = phoneNumberInput.value.trim();
    const address = addressInput.value.trim();

    let hasError = false;

    if (username === "") {
        usernameError.textContent = "Username is required.";
        hasError = true;
    }
    if (firstName === "") {
        firstNameError.textContent = "First name is required.";
        hasError = true;
    }
    if (lastName === "") {
        lastNameError.textContent = "Last name is required.";
        hasError = true;
    }
    if (password === "") {
        passwordError.textContent = "Password is required.";
        hasError = true;
    }
    if (confirmPassword === "") {
        confirmPasswordError.textContent = "Please confirm your password.";
        hasError = true;
    }
    if (birthDate === "") {
        birthDateError.textContent = "Birth date is required.";
        hasError = true;
    }
    if (gender === "") {
        genderError.textContent = "Gender is required.";
        hasError = true;
    }
    if (phoneNumber === "") {
        phoneNumberError.textContent = "Phone number is required.";
        hasError = true;
    }
    if (address === "") {
        addressError.textContent = "Address is required.";
        hasError = true;
    }

    if (password !== "" && confirmPassword !== "" &&
        password !== confirmPassword) {
        confirmPasswordError.textContent = "Kata sandi tidak cocok.";
        hasError = true;
    }

    if (phoneNumber !== "" && !/^\d+$/.test(phoneNumber)) {
        phoneNumberError.textContent = "Phone number must contain digits only.";
        hasError = true;
    }

    if (birthDate !== "") {
        const dob = new Date(birthDate + "T00:00:00");
        const today = new Date();

        today.setHours(0, 0, 0, 0); // Set today's date to midnight for accurate comparison

        if (isNaN(dob.getTime())) {
            birthDateError.textContent = "Please enter a valid birth date.";
            hasError = true;
        }
        else if (dob > today) {
            birthDateError.textContent = "Birth date cannot be in the future.";
            hasError = true;
        }
        else {
            let age = today.getFullYear() - dob.getFullYear();

            const monthDifference = today.getMonth() - dob.getMonth();

            if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < dob.getDate())) {
                age--;
            }

            if (age < 13) {
                birthDateError.textContent = "You must be at least 13 years old.";
                hasError = true;
            }
        }
    }

    if (hasError) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/Auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username,
                firstName: firstName,
                lastName: lastName,
                password: password,
                birthdate: birthDate,
                gender: gender,
                phoneNumber: phoneNumber,
                address: address
            })
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        }
        catch {
            data = { message: responseText };
        }

        if (response.ok) {
            alert("Registrasi berhasil!");
            window.location.href = "/Login";
        }
        else if (
            response.status === 409 || (data.message && data.message.toLowerCase().includes("username"))
        ) {
            usernameError.textContent = "Username telah digunakan, silakan pilih yang lain.";
        }
        else {
            usernameError.textContent = data.message || "Registration failed. Please try again.";
        }
    }
    catch (error) {
        console.error("Registration error:", error);

        usernameError.textContent = "Unable to connect to the server. Please try again.";
    }
});