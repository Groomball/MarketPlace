(function () {
    const API_BASE_URL = "https://localhost:7244/api/v1";

    const notificationButton = document.querySelector(".notification-button");
    const profileButton = document.getElementById("headerProfileButton");

    const profileImage = document.getElementById("headerProfileImage");
    const profileFallback = document.getElementById("headerProfileFallback");

    const token = sessionStorage.getItem("authToken");

    if (!notificationButton || !profileButton) {
        return;
    }

    const profileDropdown = document.createElement("div");
    profileDropdown.className = "header-dropdown profile-dropdown";
    profileDropdown.hidden = true;

    profileDropdown.innerHTML = `
        <button type="button" class="dropdown-item" id="editProfileOption">
            Edit Profile
        </button>

        <button type="button" class="dropdown-item" id="logoutOption">
            Logout
        </button>
    `;

    const notificationDropdown = document.createElement("div");
    notificationDropdown.className = "header-dropdown notification-dropdown";
    notificationDropdown.hidden = true;

    notificationDropdown.innerHTML = `
        <div class="notification-dropdown-header">
            Notifications
        </div>

        <div class="notification-list" id="notificationList">
            <p class="notification-empty">Click the bell to view notifications.</p>
        </div>
    `;

    profileButton.parentElement.appendChild(profileDropdown);
    notificationButton.parentElement.appendChild(notificationDropdown);

    const editProfileOption = document.getElementById("editProfileOption");
    const logoutOption = document.getElementById("logoutOption");
    const notificationList = document.getElementById("notificationList");

    async function loadHeaderProfile() {
        if (!token || !profileImage || !profileFallback) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/Profile`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error("Failed to load profile.");
            }

            const profile = await response.json();

            if (!profile.profileImageUrl) {
                profileImage.hidden = true;
                profileFallback.hidden = false;
                return;
            }

            profileImage.onload = function () {
                profileImage.hidden = false;
                profileFallback.hidden = true;
            };

            profileImage.onerror = function () {
                profileImage.hidden = true;
                profileFallback.hidden = false;
            };

            profileImage.src = new URL(
                profile.profileImageUrl,
                API_BASE_URL
            ).href;

        } catch (error) {
            console.error("Header profile error:", error);

            profileImage.hidden = true;
            profileFallback.hidden = false;
        }
    }

    function closeAllDropdowns() {
        profileDropdown.hidden = true;
        notificationDropdown.hidden = true;
    }

    profileButton.addEventListener("click", function (event) {
        event.stopPropagation();

        const shouldOpen = profileDropdown.hidden;

        closeAllDropdowns();

        profileDropdown.hidden = !shouldOpen;
    });

    notificationButton.addEventListener("click", function (event) {
        event.stopPropagation();

        const shouldOpen = notificationDropdown.hidden;

        closeAllDropdowns();

        notificationDropdown.hidden = !shouldOpen;

        if (shouldOpen) {
            loadNotifications();
        }
    });

    document.addEventListener("click", function (event) {
        if (
            !profileDropdown.contains(event.target) &&
            !profileButton.contains(event.target) &&
            !notificationDropdown.contains(event.target) &&
            !notificationButton.contains(event.target)
        ) {
            closeAllDropdowns();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeAllDropdowns();
        }
    });

    editProfileOption.addEventListener("click", function () {
        window.location.href = "/Profile";
    });

    logoutOption.addEventListener("click", function () {
        sessionStorage.removeItem("authToken");
        sessionStorage.removeItem("username");
        sessionStorage.removeItem("firstName");

        window.location.href = "/Login";
    });

    async function loadNotifications() {
        if (!token) {
            notificationList.innerHTML = `
                <p class="notification-empty">
                    Please log in to view notifications.
                </p>
            `;
            return;
        }

        notificationList.innerHTML = `
            <p class="notification-empty">
                Loading notifications...
            </p>
        `;

        try {
            const response = await fetch(`${API_BASE_URL}/Notifications`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error("Failed to load notifications.");
            }

            const notifications = await response.json();

            displayNotifications(notifications);

        } catch (error) {
            console.error("Notification error:", error);

            notificationList.innerHTML = `
                <p class="notification-empty">
                    Unable to load notifications.
                </p>
            `;
        }
    }

    function displayNotifications(notifications) {
        notificationList.innerHTML = "";

        if (!notifications || notifications.length === 0) {
            notificationList.innerHTML = `
                <p class="notification-empty">
                    No notifications yet.
                </p>
            `;
            return;
        }

        notifications.forEach(function (notification) {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "notification-item";

            const avatar = document.createElement("span");
            avatar.className = "notification-avatar";

            const avatarFallback = document.createElement("span");
            avatarFallback.textContent = "👤";

            const avatarImage = document.createElement("img");
            avatarImage.className = "notification-avatar-image";
            avatarImage.alt = "";
            avatarImage.hidden = true;

            avatar.appendChild(avatarFallback);
            avatar.appendChild(avatarImage);

            if (notification.buyerAvatarUrl) {
                avatarImage.onload = function () {
                    avatarImage.hidden = false;
                    avatarFallback.hidden = true;
                };

                avatarImage.onerror = function () {
                    avatarImage.hidden = true;
                    avatarFallback.hidden = false;
                };

                avatarImage.src = new URL(notification.buyerAvatarUrl, API_BASE_URL).href;
            }

            const content = document.createElement("div");
            content.className = "notification-content";

            const details = document.createElement("div");
            details.className = "notification-details";

            const buyerName = document.createElement("p");
            buyerName.className = "notification-sender";
            buyerName.textContent = notification.buyerName || "Unknown buyer";

            const timestamp = document.createElement("p");
            timestamp.className = "notification-time";
            timestamp.textContent = getRelativeTime(notification.createdAt);

            const commentPreview = document.createElement("p");
            commentPreview.className = "notification-message";

            const message = notification.commentPreview || "";
            commentPreview.textContent = message.length > 90 ? message.slice(0, 90) + "..." : message;

            details.appendChild(buyerName);
            details.appendChild(timestamp);

            content.appendChild(details);
            content.appendChild(commentPreview);

            item.appendChild(avatar);
            item.appendChild(content);

            item.addEventListener("click", function () {
                window.location.href = `/ProductDetail?id=${notification.productId}`;
            });

            notificationList.appendChild(item);
        });
    }

    function getRelativeTime(dateValue) {
        if (!dateValue) {
            return "";
        }

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) {
            return "";
        }

        const now = new Date();
        const difference = Math.max(0, now - date);

        const seconds = Math.floor(difference / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (seconds < 60) {
            return "Just now";
        }

        if (minutes < 60) {
            return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
        }

        if (hours < 24) {
            return `${hours} hour${hours === 1 ? "" : "s"} ago`;
        }

        if (days < 30) {
            return `${days} day${days === 1 ? "" : "s"} ago`;
        }

        const months = Math.floor(days / 30);

        if (months < 12) {
            return `${months} month${months === 1 ? "" : "s"} ago`;
        }

        const years = Math.floor(months / 12);

        return `${years} year${years === 1 ? "" : "s"} ago`;
    }

    loadHeaderProfile();

})();
