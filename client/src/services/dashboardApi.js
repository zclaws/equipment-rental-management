import { apiRequest } from "./apiClient";

export async function getDashboard() {
    return apiRequest("/Dashboard");
}