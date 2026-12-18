import { useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarDays,
  Search,
  SearchX,
  AlertTriangle,
  Package
} from "lucide-react";

import {
  checkEquipmentAvailability
} from "../../services/equipmentApi";

import "./EquipmentAvailability.css";

function getToday() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1)
    .padStart(2, "0");
  const day = String(today.getDate())
    .padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function EquipmentAvailability({ equipment }) {
  const [startDate, setStartDate] = useState(getToday);
  const [dueDate, setDueDate] = useState(getToday);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const today = getToday();

  function clearResult() {
    setResult(null);
    setError("");
  }

  function handleStartDateChange(event) {
    const value = event.target.value;

    setStartDate(value);

    if (value && dueDate < value) {
      setDueDate(value);
    }

    clearResult();
  }

  function handleDueDateChange(event) {
    setDueDate(event.target.value);
    clearResult();
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-CA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC"
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || !equipment.isActive) {
      return;
    }

    clearResult();

    if (!startDate || !dueDate) {
      setError("Please select both rental dates.");
      return;
    }

    if (startDate < getToday()) {
      setError("Start date cannot be in the past.");
      return;
    }

    if (dueDate < startDate) {
      setError(
        "Due date cannot be before the start date."
      );
      return;
    }

    setLoading(true);

    try {
      const data = await checkEquipmentAvailability(
        equipment.id,
        startDate,
        dueDate
      );

      setResult(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="equipment-information-panel">

      {/* Section header */}
      <div className="equipment-information-header availability-header">
        <div>
          <h2>Check availability</h2>

          <p>
            Find available units for a specific rental period.
          </p>
        </div>

        <div className="availability-header-icon">
          <CalendarDays size={22} />
        </div>
      </div>

      <div className="availability-body">

        {/* Inactive equipment warning */}
        {!equipment.isActive && (
          <div className="availability-notice">
            <AlertTriangle size={19} />

            <p>
              This equipment is inactive. Reactivate it
              before checking rental availability.
            </p>
          </div>
        )}

        {/* Date selection */}
        <form
          className="availability-form"
          onSubmit={handleSubmit}
        >
          <div className="availability-field">
            <label htmlFor="availability-start-date">
              Start date
            </label>

            <input
              id="availability-start-date"
              type="date"
              value={startDate}
              min={today}
              onChange={handleStartDateChange}
              disabled={loading || !equipment.isActive}
              required
            />
          </div>

          <div className="availability-field">
            <label htmlFor="availability-due-date">
              Due date
            </label>

            <input
              id="availability-due-date"
              type="date"
              value={dueDate}
              min={startDate || today}
              onChange={handleDueDateChange}
              disabled={loading || !equipment.isActive}
              required
            />
          </div>

          <button
            type="submit"
            className="equipment-primary-button"
            disabled={
              loading ||
              !equipment.isActive ||
              !startDate ||
              !dueDate
            }
          >
            <Search size={17} />

            {loading
              ? "Checking..."
              : "Check availability"}
          </button>
        </form>

        <p className="availability-hint">
          Both the start date and due date are included
          in the rental period.
        </p>

        {/* Error */}
        {error && (
          <div
            className="availability-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Availability results */}
        {result && (
          <div
            className="availability-results"
            aria-live="polite"
          >
            <div className="availability-results-heading">
              <h3>Availability results</h3>

              <p>
                {formatDate(result.startDate)}
                {" – "}
                {formatDate(result.dueDate)}
              </p>
            </div>

            {/* Result statistics */}
            <div className="availability-summary">

              <div className="availability-summary-card">
                <span>Total units</span>

                <strong>
                  {result.totalQuantity}
                </strong>
              </div>

              <div className="availability-summary-card available">
                <span>Available</span>

                <strong>
                  {result.availableQuantity}
                </strong>
              </div>

              <div className="availability-summary-card unavailable">
                <span>Unavailable</span>

                <strong>
                  {result.unavailableQuantity}
                </strong>
              </div>

            </div>

            {/* Available units */}
            {result.availableUnits.length === 0 ? (
              <div className="equipment-empty">
                <SearchX size={32} />

                <h3>No available units</h3>

                <p>
                  No units are available for the selected
                  rental period. Try different dates.
                </p>
              </div>
            ) : (
              <div className="availability-unit-list">
                <h3>Available units</h3>

                <div className="equipment-table-wrapper">
                  <table className="equipment-table availability-table">
                    <thead>
                      <tr>
                        <th>Asset tag</th>
                        <th>Condition</th>
                        <th>Current status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.availableUnits.map((unit) => (
                        <tr key={unit.id}>
                          <td>
                            <Link
                              to={`/equipment/${equipment.id}/units/${unit.id}`}
                              className="availability-unit-link"
                            >
                              <Package size={17} />
                              {unit.assetTag}
                            </Link>
                          </td>

                          <td>
                            <span
                              className={`equipment-condition-badge ${unit.condition.toLowerCase()}`}
                            >
                              {unit.condition}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`equipment-unit-status ${unit.status.toLowerCase()}`}
                            >
                              <span className="equipment-status-dot" />
                              {unit.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p className="availability-hint">
              Availability is based on current inventory
              and rental records. Checking availability
              does not reserve any units.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default EquipmentAvailability;