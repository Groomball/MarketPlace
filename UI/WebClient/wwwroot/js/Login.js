const API_BASE_URL = "https://localhost:7244/api/v1";

const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

const usernameError = document.getElementById("usernameError");
const passwordError = document.getElementById("passwordError");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Clear previous errors
    usernameError.textContent = "";
    passwordError.textContent = "";

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    let hasError = false;

    if (username === "") {
        usernameError.textContent = "Username is required.";
        hasError = true;
    }

    if (password === "") {
        passwordError.textContent = "Password is required.";
        hasError = true;
    }

    if (hasError) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/Auth/login`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            data = { message: responseText };
        }

        if (response.status === 200) {
            sessionStorage.setItem("authToken", data.token);
            sessionStorage.setItem("username", data.username);
            sessionStorage.setItem("firstName", data.firstName);

            window.location.href = "/Home";
        }
        else if (response.status === 429) {
            passwordError.textContent = "Terlalu banyak percobaan, coba lagi nanti.";
        }
        else {
            passwordError.textContent = data.message || "Username atau password salah.";
        }
    }
    catch (error) {
        console.error("Login error:", error);
        passwordError.textContent = "Unable to connect to the server. Please try again.";
    }
});