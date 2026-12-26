import { apiRequest } from "./apiClient";

export function login(username, password) {
    return apiRequest("/Auth/login", {
        method: "POST",
        authenticated: false,
        body: JSON.stringify({
            username,
            password,
        }),
    });
}

export function getCurrentUser() {
    return apiRequest("/Auth/me");
}

export function changePassword(currentPassword, newPassword) {
  return apiRequest("/Auth/change-password", {
    method: "PUT",
    body: JSON.stringify({
      currentPassword,
      newPassword,
    }),
  });
}