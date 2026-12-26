import {
    getAccessToken,
    removeAccessToken,
} from "../utils/tokenStorage";

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5065/api"
).replace(/\/+$/, "");

export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";

export async function apiRequest(
    endpoint,
    { authenticated = true, ...options } = {}
) {
    const headers = new Headers(options.headers);

    headers.set("Accept", "application/json");

    if (options.body != null && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const token = authenticated ? getAccessToken() : null;

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const path = endpoint.startsWith("/")
        ? endpoint
        : `/${endpoint}`;

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (!response.ok) {
        // Clear the session only if this request used
        // the token that is still currently stored.
        if (
            response.status === 401 &&
            authenticated &&
            token &&
            getAccessToken() === token
        ) {
            removeAccessToken();

            window.dispatchEvent(
                new Event(AUTH_UNAUTHORIZED_EVENT)
            );
        }

        let message = `Request failed (${response.status}).`;

        if (typeof data === "string" && data.trim()) {
            message = data;
        } else if (data?.errors) {
            const validationErrors = [
                ...new Set(
                    Object.values(data.errors)
                        .flat()
                        .filter(
                            (value) => typeof value === "string"
                        )
                ),
            ];

            message =
                validationErrors.join(" ") ||
                data.message ||
                data.title ||
                message;
        } else if (data?.message) {
            message = data.message;
        } else if (data?.detail) {
            message = data.detail;
        } else if (data?.title) {
            message = data.title;
        } else if (response.status === 401) {
            message = "Your session is invalid or has expired.";
        } else if (response.status === 403) {
            message = "You do not have permission to perform this action.";
        } else if (response.status === 429) {
            message = "Too many requests. Please try again later.";
        }

        const error = new Error(message);

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
}