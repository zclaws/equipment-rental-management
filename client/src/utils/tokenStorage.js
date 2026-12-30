const TOKEN_KEY = "equipmentRentalAccessToken";

function isValidAccessToken(token) {
    return (
        typeof token === "string" &&
        token.trim().length > 0 &&
        !/\s/.test(token) &&
        token !== "null" &&
        token !== "undefined"
    );
}

export function getAccessToken() {
    try {
        const token = sessionStorage.getItem(TOKEN_KEY);

        return isValidAccessToken(token)
            ? token
            : null;
    } catch {
        return null;
    }
}

export function setAccessToken(token) {
    if (!isValidAccessToken(token)) {
        throw new Error("Invalid access token.");
    }

    try {
        sessionStorage.setItem(TOKEN_KEY, token);
    } catch {
        throw new Error(
            "Unable to store the authentication session."
        );
    }
}

export function removeAccessToken() {
    try {
        sessionStorage.removeItem(TOKEN_KEY);
    } catch {
        // Allow local authentication state to be cleared
        // even when browser storage is unavailable.
    }
}