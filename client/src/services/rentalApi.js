const API_URL = "http://localhost:5065/api";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const content = await response.text();

  let data = null;

  if (content) {
    try {
      data = JSON.parse(content);
    } catch {
      data = content;
    }
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;

    if (typeof data === "string") {
      message = data;
    } else if (data?.errors) {
      message = [
        ...new Set(Object.values(data.errors).flat())
      ].join(" ");
    } else if (data?.detail) {
      message = data.detail;
    } else if (data?.message) {
      message = data.message;
    } else if (data?.title) {
      message = data.title;
    }

    const error = new Error(message);

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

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
  sortBy = "createdAt",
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

export function calculateRefundEstimate(
  rental,
  payment,
  amount
) {
  const summary = rental.financialSummary;

  const totalCost = moneyToCents(
    summary.totalCost
  );

  const currentNetPayments = moneyToCents(
    summary.netPayments
  );

  const currentTotalRefunds = moneyToCents(
    summary.totalRefunds
  );

  const paymentRefunded = moneyToCents(
    payment.totalRefunded
  );

  const paymentRemaining = moneyToCents(
    payment.remainingRefundableAmount
  );

  const refundAmount = moneyToCents(amount);

  const updatedNetPayments =
    currentNetPayments - refundAmount;

  const updatedTotalRefunds =
    currentTotalRefunds + refundAmount;

  const updatedPaymentRefunded =
    paymentRefunded + refundAmount;

  const remainingPaymentRefundable = Math.max(
    0,
    paymentRemaining - refundAmount
  );

  const remainingRefundDue = Math.max(
    0,
    updatedNetPayments - totalCost
  );

  const outstandingBalance = Math.max(
    0,
    totalCost - updatedNetPayments
  );

  const paymentStatus =
    updatedNetPayments > totalCost
      ? "Overpaid"
      : totalCost === 0
        ? "NotRequired"
        : updatedNetPayments === 0
          ? "Unpaid"
          : updatedNetPayments < totalCost
            ? "PartiallyPaid"
            : "Paid";

  return {
    refundAmount: refundAmount / 100,

    updatedNetPayments:
      updatedNetPayments / 100,

    updatedTotalRefunds:
      updatedTotalRefunds / 100,

    updatedPaymentRefunded:
      updatedPaymentRefunded / 100,

    remainingPaymentRefundable:
      remainingPaymentRefundable / 100,

    remainingRefundDue:
      remainingRefundDue / 100,

    outstandingBalance:
      outstandingBalance / 100,

    paymentStatus,
  };
}