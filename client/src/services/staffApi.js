import { apiRequest } from "./apiClient";

// Get all staff accounts
export function getStaff() {
  return apiRequest("/Staff");
}

// Get a specific staff account
export function getStaffById(id) {
  return apiRequest(`/Staff/${id}`);
}

// Create a staff account
export function createStaff(data) {
  return apiRequest("/Staff", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Update staff information
export function updateStaff(id, data) {
  return apiRequest(`/Staff/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// Update account role
export function updateStaffRole(id, role) {
  return apiRequest(`/Staff/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

// Activate or deactivate an account
export function updateStaffStatus(id, isActive) {
  return apiRequest(`/Staff/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

// Reset account password
export function resetStaffPassword(id, newPassword) {
  return apiRequest(`/Staff/${id}/password`, {
    method: "PUT",
    body: JSON.stringify({ newPassword }),
  });
}