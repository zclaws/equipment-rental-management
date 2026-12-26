const TOKEN_KEY = "equipmentRentalAccessToken";

export function getAccessToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token) {
    sessionStorage.setItem(TOKEN_KEY, token);
}

export function removeAccessToken() {
    sessionStorage.removeItem(TOKEN_KEY);
}