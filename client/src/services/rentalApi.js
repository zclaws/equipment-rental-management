import { apiRequest as request } from "./apiClient";

// =========================
// Rentals
// =========================

export function getRentals({
  page = 1,
  pageSize = 10,
  search = "",
  status = "all",
  rentalActivity = "all",
  paymentStatus = "all",
  sortBy = "rentalActivity",
  sortDescending = true,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy,
    sortDescending: String(sortDescending),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (status !== "all") {
    params.set("status", status);
  }

  if (rentalActivity !== "all") {
    params.set("rentalActivity", rentalActivity);
  }

  if (paymentStatus !== "all") {
    params.set("paymentStatus", paymentStatus);
  }

  return request(`/Rentals?${params}`);
}

export function getRentalStatistics() {
  return request("/Rentals/statistics");
}

export function getRentalById(id) {
  return request(`/Rentals/${id}`);
}

export function getRentalFinancialSummary(id) {
  return request(`/Rentals/${id}/total`);
}

export function createRental(data) {
  return request("/Rentals", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function updateRentalNotes(id, notes) {
  return request(`/Rentals/${id}/notes`, {
    method: "PUT",
    body: JSON.stringify({ notes })
  });
}

export function cancelRental(id, data) {
  return request(`/Rentals/${id}/cancel`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

// =========================
// Rental items
// =========================

export function getRentalItems() {
  return request("/RentalItems");
}

export function getRentalItemById(id) {
  return request(`/RentalItems/${id}`);
}

export function getRentalItemExtensions(id) {
  return request(`/RentalItems/${id}/extensions`);
}

export function addRentalItems(data) {
  return request("/RentalItems/batch", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

// =========================
// Checkout and return
// =========================

export function checkoutRentalItems(data) {
  return request("/RentalItems/batch/checkout", {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function returnRentalItems(data) {
  return request("/RentalItems/batch/return", {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

// =========================
// Rental item modifications
// =========================

export function rescheduleRentalItem(id, data) {
  return request(`/RentalItems/${id}/dates`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function replaceRentalItemUnit(id, data) {
  return request(`/RentalItems/${id}/replace`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function extendRentalItem(id, data) {
  return request(`/RentalItems/${id}/extend`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function cancelRentalItems(data) {
  return request("/RentalItems/batch/cancel", {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

// =========================
// Payments and refunds
// =========================

export function getRentalPayments(rentalId) {
  return request(`/Rentals/${rentalId}/payments`);
}

export function recordRentalPayment(rentalId, data) {
  return request(`/Rentals/${rentalId}/payments`, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function recordRentalRefund(paymentId, data) {
  return request(`/RentalPayments/${paymentId}/refunds`, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

