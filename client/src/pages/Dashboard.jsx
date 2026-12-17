
import { useEffect, useState } from "react";
import {
  Package,
  Users,
  ShoppingBag,
  Clock,
  CalendarDays
} from "lucide-react";
import "./Dashboard.css";

const API_URL = "http://localhost:5065/api";

function Dashboard() {
  const [equipment, setEquipment] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [rentalItems, setRentalItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const responses = await Promise.all([
          fetch(`${API_URL}/Equipment`),
          fetch(`${API_URL}/Customers`),
          fetch(`${API_URL}/Rentals`),
          fetch(`${API_URL}/RentalItems`),
          fetch(`${API_URL}/Categories`)
        ]);

        if (responses.some((response) => !response.ok)) {
          throw new Error("Failed to load dashboard data.");
        }

        const [
          equipmentData,
          customersData,
          rentalsData,
          rentalItemsData,
          categoriesData
        ] = await Promise.all(
          responses.map((response) => response.json())
        );

        setEquipment(equipmentData);
        setCustomers(customersData);
        setRentals(rentalsData);
        setRentalItems(rentalItemsData);
        setCategories(categoriesData);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  // Current local date
  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const formattedDate = now.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-CA",
      {
        month: "short",
        day: "numeric",
        year: "numeric"
      }
    );
  }

  // Equipment statistics
  const totalEquipmentUnits = equipment.reduce(
    (total, item) => total + item.totalQuantity,
    0
  );

  const availableEquipmentUnits = equipment.reduce(
    (total, item) => total + item.availableQuantity,
    0
  );

  // Rental statistics
  const activeRentals = rentals.filter(
    (rental) => rental.status === "Active"
  );

  // Only physically checked-out equipment
  const checkedOutItems = rentalItems.filter(
    (item) => item.status === "Active"
  );

  // Overdue rental items
  const overdueItems = checkedOutItems.filter(
    (item) => item.isOverdue
  );

  // Count unique rentals rather than individual units
  const overdueRentals = new Set(
    overdueItems.map((item) => item.rentalId)
  ).size;

  const dueTodayRentals = new Set(
    checkedOutItems
      .filter((item) => item.dueDate === today)
      .map((item) => item.rentalId)
  ).size;

  // Returns to watch, sorted by due date
  const upcomingReturns = [...checkedOutItems]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  function getReturnStatus(item) {
    if (item.isOverdue) {
      return "Overdue";
    }

    if (item.dueDate === today) {
      return "Due today";
    }

    return "Upcoming";
  }

  function getCustomerName(rentalId) {
    return (
      rentals.find((rental) => rental.id === rentalId)
        ?.customerName || "Unknown customer"
    );
  }

  // Inventory grouped by category
  const inventoryByCategory = categories.map((category) => {
    const categoryEquipment = equipment.filter(
      (item) => item.categoryId === category.id
    );

    const total = categoryEquipment.reduce(
      (sum, item) => sum + item.totalQuantity,
      0
    );

    const available = categoryEquipment.reduce(
      (sum, item) => sum + item.availableQuantity,
      0
    );

    return {
      id: category.id,
      name: category.name,
      total,
      available,
      percentage: total > 0
        ? (available / total) * 100
        : 0
    };
  });

  if (loading) {
    return (
      <p className="dashboard-message">
        Loading dashboard...
      </p>
    );
  }

  if (error) {
    return (
      <p className="dashboard-message">
        {error}
      </p>
    );
  }

  return (
    <div className="dashboard">

      {/* Dashboard banner */}
      <div className="dashboard-banner">
        <div>
          <p className="dashboard-eyebrow">
            Operations overview
          </p>

          <h1>Rental dashboard</h1>
        </div>

        <div className="dashboard-date">
          <CalendarDays size={18} />
          <span>{formattedDate}</span>
        </div>
      </div>

      {/* Statistic cards */}
      <div className="dashboard-cards">

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Equipment units</h3>

            <div className="dashboard-card-icon">
              <Package size={20} />
            </div>
          </div>

          <p className="dashboard-number">
            {totalEquipmentUnits}
          </p>

          <p className="dashboard-card-description">
            {availableEquipmentUnits} available
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Registered renters</h3>

            <div className="dashboard-card-icon">
              <Users size={20} />
            </div>
          </div>

          <p className="dashboard-number">
            {customers.length}
          </p>

          <p className="dashboard-card-description">
            Customer directory
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Open rentals</h3>

            <div className="dashboard-card-icon">
              <ShoppingBag size={20} />
            </div>
          </div>

          <p className="dashboard-number">
            {activeRentals.length}
          </p>

          <p className="dashboard-card-description">
            {dueTodayRentals} due today
          </p>
        </div>

        <div className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Overdue rentals</h3>

            <div className="dashboard-card-icon overdue-icon">
              <Clock size={20} />
            </div>
          </div>

          <p className="dashboard-number">
            {overdueRentals}
          </p>

          <p className="dashboard-card-description">
            {overdueRentals > 0
              ? "Needs follow-up"
              : "All rentals on track"}
          </p>
        </div>

      </div>

      <div className="dashboard-details">

        {/* Returns to watch */}
        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Returns to watch</h2>
            <p>Checked-out equipment, ordered by due date</p>
          </div>

          {upcomingReturns.length === 0 ? (
            <p className="dashboard-empty">
              No upcoming returns.
            </p>
          ) : (
            <div className="dashboard-table-wrapper">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Equipment</th>
                    <th>Due date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {upcomingReturns.map((item) => {
                    const status = getReturnStatus(item);

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="return-equipment">
                            {item.equipmentName}
                          </div>

                          <div className="return-customer">
                            {getCustomerName(item.rentalId)}
                            {" · "}
                            {item.assetTag}
                          </div>
                        </td>

                        <td>{formatDate(item.dueDate)}</td>

                        <td>
                          <span
                            className={`return-status ${
                              status.toLowerCase().replace(" ", "-")
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Inventory by category */}
        <section className="dashboard-panel">
          <div className="dashboard-panel-header">
            <h2>Inventory by category</h2>
            <p>Available units across all categories</p>
          </div>

          <div className="inventory-categories">
            {inventoryByCategory.length === 0 && (
              <p className="dashboard-empty">
                No categories found.
              </p>
            )}

            {inventoryByCategory.map((category) => (
              <div
                className="inventory-category"
                key={category.id}
              >
                <div className="inventory-category-header">
                  <span>{category.name}</span>

                  <span className="inventory-quantity">
                    {category.available} / {category.total}
                  </span>
                </div>

                <div
                  className="inventory-bar"
                  role="progressbar"
                  aria-label={`${category.name} availability`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(category.percentage)}
                >
                  <div
                    className="inventory-bar-fill"
                    style={{
                      width: `${category.percentage}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="inventory-legend">
            <div className="inventory-legend-item">
              <span className="legend-available" />
              Available
            </div>

            <div className="inventory-legend-item">
              <span className="legend-unavailable" />
              Unavailable
            </div>
          </div>

          <div className="inventory-total">
            <span>Total available units</span>

            <strong>
              {availableEquipmentUnits} / {totalEquipmentUnits}
            </strong>
          </div>
        </section>

      </div>
    </div>
  );
}

export default Dashboard;
