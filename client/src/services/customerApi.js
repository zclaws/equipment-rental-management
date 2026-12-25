const API_URL = "http://localhost:5065/api/Customers";

async function request(endpoint = "", options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type");
    let message = `Request failed (${response.status}).`;

    if (contentType?.includes("json")) {
      const data = await response.json();

      if (data.errors) {
        message = [
          ...new Set(Object.values(data.errors).flat()),
        ].join(" ");
      } else {
        message =
          data.detail || data.message || data.title || message;
      }
    } else {
      const text = await response.text();

      if (text) {
        message = text;
      }
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getCustomers() {
  return request();
}

export function getCustomerStatistics() {
  return request("/statistics");
}

export function getPagedCustomers({
  page = 1,
  pageSize = 10,
  search = "",
  status = "all",
  rentalActivity = "all",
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
    params.set("isActive", String(status === "active"));
  }

  if (rentalActivity !== "all") {
    params.set("rentalActivity", rentalActivity);
  }

  return request(`/paged?${params}`);
}

export function getCustomerById(id) {
  return request(`/${id}`);
}

export function getCustomerEligibility(id) {
  return request(`/${id}/eligibility`);
}

export function getCustomerCurrentRental(id) {
  return request(`/${id}/current-rental`);
}

export function getCustomerRentalHistory(
  id,
  {
    page = 1,
    pageSize = 10,
    sortBy = "rentalId",
    sortDescending = true,
  } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy,
    sortDescending: String(sortDescending),
  });

  return request(
    `/${id}/rental-history/paged?${params.toString()}`
  );
}


export function createCustomer(customer) {
  return request("", {
    method: "POST",
    body: JSON.stringify(customer),
  });
}

export function updateCustomer(id, customer) {
  return request(`/${id}`, {
    method: "PUT",
    body: JSON.stringify(customer),
  });
}

export function updateCustomerStatus(id, isActive) {
  return request(`/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export function deleteCustomer(id) {
  return request(`/${id}`, {
    method: "DELETE",
  });
}