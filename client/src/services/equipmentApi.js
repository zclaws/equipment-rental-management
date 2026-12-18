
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
    let message = "Something went wrong.";

    if (typeof data === "string") {
      message = data;
    } else if (data?.errors) {
      message = Object.values(data.errors)
        .flat()
        .join(" ");
    } else if (data?.message) {
      message = data.message;
    } else if (data?.title) {
      message = data.title;
    }

    throw new Error(message);
  }

  return data;
}

// =========================
// Equipment
// =========================

export function getEquipment() {
  return request("/Equipment");
}

export function getEquipmentById(id) {
  return request(`/Equipment/${id}`);
}

export function createEquipment(data) {
  return request("/Equipment", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function updateEquipment(id, data) {
  return request(`/Equipment/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function updateEquipmentStatus(id, isActive) {
  return request(`/Equipment/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive })
  });
}

export function deleteEquipment(id) {
  return request(`/Equipment/${id}`, {
    method: "DELETE"
  });
}

export function getPagedEquipment({
  page = 1,
  pageSize = 10,
  search = "",
  categoryId = "all",
  status = "all",
  sortBy = "name",
  sortDescending = false
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy,
    sortDescending: String(sortDescending)
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (categoryId !== "all") {
    params.set("categoryId", categoryId);
  }

  if (status !== "all") {
    params.set("isActive", String(status === "active"));
  }

  return request(`/Equipment/paged?${params}`);
}

export function getEquipmentStatistics() {
  return request("/Equipment/statistics");
}

// =========================
// Categories
// =========================

export function getCategories() {
  return request("/Categories");
}

export function createCategory(data) {
  return request("/Categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateCategory(id, data) {
  return request(`/Categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function deleteCategory(id) {
  return request(`/Categories/${id}`, {
    method: "DELETE"
  });
}

// =========================
// Equipment units
// =========================

export function getEquipmentUnits(equipmentId) {
  return request(
    `/EquipmentUnit/equipment/${equipmentId}`
  );
}

export function getEquipmentUnitById(id) {
  return request(`/EquipmentUnit/${id}`);
}

export function createEquipmentUnits(data) {
  return request("/EquipmentUnit", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function updateEquipmentUnit(id, data) {
  return request(`/EquipmentUnit/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function updateEquipmentUnitStatus(id, status) {
  return request(`/EquipmentUnit/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
}

export function getPagedEquipmentUnits(
  equipmentId,
  {
    page = 1,
    pageSize = 10,
    search = "",
    status = "all",
    condition = "all",
    sortBy = "assetTag",
    sortDescending = false
  } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy,
    sortDescending: String(sortDescending)
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (status !== "all") {
    params.set("status", status);
  }

  if (condition !== "all") {
    params.set("condition", condition);
  }

  return request(
    `/EquipmentUnit/equipment/${equipmentId}/paged?${params}`
  );
}

// =========================
// Reservations
// =========================

export function getUnitReservations(id) {
  return request(`/EquipmentUnit/${id}/reservations`);
}

export function getUnitRentalHistory(id) {
  return request(`/EquipmentUnit/${id}/history`);
}

export function getPagedUnitRentalHistory(
  id,
  {
    page = 1,
    pageSize = 10,
    sortBy = "historyDate",
    sortDescending = true
  } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    sortBy,
    sortDescending: String(sortDescending)
  });

  return request(
    `/EquipmentUnit/${id}/history/paged?${params}`
  );
}

// =========================
// Availability
// =========================

export function checkEquipmentAvailability(
  id,
  startDate,
  dueDate
) {
  const params = new URLSearchParams({
    startDate,
    dueDate
  });

  return request(
    `/Equipment/${id}/availability?${params}`
  );
}
