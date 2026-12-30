import { useRef, useState } from "react";
import {
  Package,
  Search,
  Plus,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import Select from "../common/Select";
import LoadingState from "../common/LoadingState";
import ErrorMessage from "../common/ErrorMessage";

import {
  checkEquipmentAvailability,
} from "../../services/equipmentApi";

import {
  getBusinessToday,
  calculateRentalDays,
  calculateEstimatedCost,
  hasDraftUnitConflict,
  isValidRentalDate,
  isValidDailyPrice,
} from "../../utils/rentalUtils";

import { formatCurrency } from "../../utils/formatCurrency";

export default function RentalEquipmentSelector({
  equipment,
  draftItems,
  onAddItems,
  disabled = false,
  disabledReason = "",
}) {
  const today = getBusinessToday();

  const [category, setCategory] = useState("all");
  const [equipmentId, setEquipmentId] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);

  const [availability, setAvailability] = useState(null);
  const [selectedUnitIds, setSelectedUnitIds] = useState([]);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);

  const activeEquipment = equipment.filter(
    (item) => item.isActive
  );

  const categories = [
    ...new Set(
      activeEquipment
        .map((item) => item.categoryName)
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  const categoryOptions = [
    {
      value: "all",
      label: "All categories",
    },
    ...categories.map((name) => ({
      value: name,
      label: name,
    })),
  ];

  const filteredEquipment = activeEquipment.filter(
    (item) =>
      category === "all" ||
      item.categoryName === category
  );

  const selectedEquipment = filteredEquipment.find(
    (item) => String(item.id) === equipmentId
  );

  const equipmentOptions = filteredEquipment.map((item) => ({
    value: String(item.id),
    label: `${item.name} (${item.equipmentCode})`,
  }));

  const validDates =
    isValidRentalDate(startDate) &&
    isValidRentalDate(dueDate) &&
    startDate >= today &&
    dueDate >= startDate;

  const validDailyPrice =
    Boolean(selectedEquipment) &&
    isValidDailyPrice(selectedEquipment.dailyPrice);

  const rentalDays = calculateRentalDays(
    startDate,
    dueDate
  );

  // =========================
  // Reset availability
  // =========================

  function resetAvailability() {
    requestId.current += 1;

    setAvailability(null);
    setSelectedUnitIds([]);
    setLoading(false);
    setRefreshing(false);
    setError("");
  }

  function handleCategoryChange(value) {
    resetAvailability();
    setCategory(value);
    setEquipmentId("");
  }

  function handleEquipmentChange(value) {
    resetAvailability();
    setEquipmentId(value);
  }

  function handleStartDateChange(value) {
    resetAvailability();
    setStartDate(value);

    if (value > dueDate) {
      setDueDate(value);
    }
  }

  function handleDueDateChange(value) {
    resetAvailability();
    setDueDate(value);
  }

  // =========================
  // Check availability
  // =========================

  async function handleCheckAvailability() {
    if (
      disabled ||
      loading ||
      refreshing ||
      !selectedEquipment ||
      !validDates
    ) {
      return;
    }

    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");
    setAvailability(null);
    setSelectedUnitIds([]);

    try {
      const data = await checkEquipmentAvailability(
        selectedEquipment.id,
        startDate,
        dueDate
      );

      if (currentRequest !== requestId.current) return;

      setAvailability(data);
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err.message || "Failed to check equipment availability."
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  // =========================
  // Refresh availability
  // =========================

  async function handleRefreshAvailability() {
    if (
      disabled ||
      loading ||
      refreshing ||
      !selectedEquipment ||
      !validDates
    ) {
      return;
    }

    const currentRequest = ++requestId.current;

    setRefreshing(true);
    setError("");

    try {
      const data = await checkEquipmentAvailability(
        selectedEquipment.id,
        startDate,
        dueDate
      );

      if (currentRequest !== requestId.current) return;

      setAvailability(data);

      setSelectedUnitIds((previous) =>
        previous.filter((id) =>
          (data.availableUnits ?? []).some(
            (unit) => unit.id === id
          )
        )
      );
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setAvailability(null);
      setSelectedUnitIds([]);

      setError(
        err.message || "Failed to refresh equipment availability."
      );
    } finally {
      if (currentRequest === requestId.current) {
        setRefreshing(false);
      }
    }
  }

  // =========================
  // Unit selection
  // =========================

  const availableUnits =
    availability?.availableUnits ?? [];

  const selectableUnits = availableUnits.filter(
    (unit) =>
      !hasDraftUnitConflict(
        draftItems,
        unit.id,
        startDate,
        dueDate
      )
  );

  const selectedUnits = selectableUnits.filter(
    (unit) => selectedUnitIds.includes(unit.id)
  );

  const allSelected =
    selectableUnits.length > 0 &&
    selectedUnits.length === selectableUnits.length;

  function handleToggleUnit(unitId) {
    if (disabled || loading || refreshing) return;

    setSelectedUnitIds((previous) =>
      previous.includes(unitId)
        ? previous.filter((id) => id !== unitId)
        : [...previous, unitId]
    );
  }

  function handleSelectAll() {
    if (disabled || loading || refreshing) return;

    setSelectedUnitIds(
      allSelected
        ? []
        : selectableUnits.map((unit) => unit.id)
    );
  }

  // =========================
  // Add items to rental draft
  // =========================

  function handleAddItems() {
    if (
      disabled ||
      loading ||
      refreshing ||
      !selectedEquipment ||
      !validDates ||
      !validDailyPrice ||
      !availability ||
      selectedUnits.length === 0 ||
      estimatedCost === null
    ) {
      return;
    }

    const newItems = selectedUnits.map((unit) => ({
      draftId: crypto.randomUUID(),
      equipmentId: selectedEquipment.id,
      equipmentName: selectedEquipment.name,
      equipmentCode: selectedEquipment.equipmentCode,
      equipmentUnitId: unit.id,
      assetTag: unit.assetTag,
      condition: unit.condition,
      dailyPrice: selectedEquipment.dailyPrice,
      startDate,
      dueDate,
    }));

    onAddItems(newItems);

    setSelectedUnitIds([]);
  }

  const unitEstimatedCost =
    selectedEquipment && validDates && validDailyPrice
      ? calculateEstimatedCost(
        selectedEquipment.dailyPrice,
        startDate,
        dueDate
      )
      : null;

  const estimatedCostCents =
    unitEstimatedCost !== null
      ? Math.round(unitEstimatedCost * 100) *
      selectedUnits.length
      : null;

  const estimatedCost =
    estimatedCostCents !== null &&
      Number.isSafeInteger(estimatedCostCents)
      ? estimatedCostCents / 100
      : null;

  // =========================
  // Component
  // =========================

  return (
    <section className="rental-create-panel">
      <div className="rental-section-heading">
        <h2>Add equipment</h2>

        <p>
          Select equipment and reservation dates to check
          available units.
        </p>
      </div>

      {disabled && disabledReason && (
        <div className="rental-selector-notice">
          <AlertCircle size={18} aria-hidden="true" />

          <span>{disabledReason}</span>
        </div>
      )}

      {/* Category selection */}

      <div className="rental-field">
        <label>Category</label>

        <Select
          value={category}
          onValueChange={handleCategoryChange}
          options={categoryOptions}
          placeholder="Select category"
          aria-label="Select category"
          disabled={disabled}
        />
      </div>

      {/* Equipment selection */}

      <div className="rental-field">
        <label>Equipment</label>

        <Select
          value={equipmentId}
          onValueChange={handleEquipmentChange}
          options={equipmentOptions}
          placeholder="Select equipment"
          aria-label="Select equipment"
          disabled={disabled}
        />
      </div>

      {selectedEquipment && (
        <div className="rental-equipment-summary">
          <div className="table-identity-icon">
            <Package size={20} aria-hidden="true" />
          </div>

          <div className="rental-equipment-summary-info">
            <strong>{selectedEquipment.name}</strong>

            <span>
              {selectedEquipment.equipmentCode}
              {" · "}
              {selectedEquipment.categoryName}
            </span>
          </div>

          <strong className="rental-daily-price">
            {formatCurrency(selectedEquipment.dailyPrice)}
            <span> / day</span>
          </strong>
        </div>
      )}

      {/* Reservation dates */}

      <div className="rental-date-grid">
        <div className="rental-field">
          <label htmlFor="rental-start-date">
            Start date
          </label>

          <input
            id="rental-start-date"
            type="date"
            value={startDate}
            min={today}
            onChange={(event) =>
              handleStartDateChange(event.target.value)
            }
            disabled={disabled}
          />
        </div>

        <div className="rental-field">
          <label htmlFor="rental-due-date">
            Due date
          </label>

          <input
            id="rental-due-date"
            type="date"
            value={dueDate}
            min={startDate || today}
            onChange={(event) =>
              handleDueDateChange(event.target.value)
            }
            disabled={disabled}
          />
        </div>
      </div>

      {validDates && (
        <span className="rental-duration">
          Rental duration: {rentalDays}{" "}
          {rentalDays === 1 ? "day" : "days"}
        </span>
      )}

      {/* Check availability */}

      <div className="rental-availability-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={handleCheckAvailability}
          disabled={
            disabled ||
            loading ||
            refreshing ||
            !selectedEquipment ||
            !validDates
          }
        >
          <Search size={18} aria-hidden="true" />

          {loading
            ? "Checking availability..."
            : "Check availability"}
        </button>
      </div>

      {loading && (
        <LoadingState message="Checking available units..." />
      )}

      {error && (
        <ErrorMessage
          message={error}
          onRetry={handleCheckAvailability}
          loading={loading || refreshing}
        />
      )}

      {/* Availability results */}

      {availability && (
        <div className="rental-availability-results">
          <div className="rental-availability-heading">
            <div>
              <h3>Available units</h3>

              <p>
                {selectableUnits.length} of{" "}
                {availability.totalQuantity} units
                available for selection.
              </p>
            </div>

            <span className="status-badge active">
              {selectedUnits.length} selected
            </span>
          </div>

          {availableUnits.length === 0 ? (
            <div className="rental-selector-notice">
              <AlertCircle size={18} aria-hidden="true" />

              <span>
                No units are available for the selected dates.
                Try another date range or equipment type.
              </span>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <input
                        type="checkbox"
                        aria-label="Select all available units"
                        checked={allSelected}
                        ref={(element) => {
                          if (element) {
                            element.indeterminate =
                              selectedUnits.length > 0 &&
                              !allSelected;
                          }
                        }}
                        onChange={handleSelectAll}
                        disabled={
                          disabled ||
                          loading ||
                          refreshing ||
                          selectableUnits.length === 0
                        }
                      />
                    </th>

                    <th scope="col">Asset Tag</th>
                    <th scope="col">Condition</th>
                    <th scope="col">Current Status</th>
                    <th scope="col">Availability</th>
                  </tr>
                </thead>

                <tbody>
                  {availableUnits.map((unit) => {
                    const hasConflict = hasDraftUnitConflict(
                      draftItems,
                      unit.id,
                      startDate,
                      dueDate
                    );

                    return (
                      <tr
                        key={unit.id}
                        className={
                          hasConflict
                            ? "rental-unit-unselectable"
                            : ""
                        }
                      >
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select ${unit.assetTag}`}
                            checked={
                              !hasConflict &&
                              selectedUnitIds.includes(unit.id)
                            }
                            onChange={() =>
                              handleToggleUnit(unit.id)
                            }
                            disabled={
                              disabled ||
                              loading ||
                              refreshing ||
                              hasConflict
                            }
                          />
                        </td>

                        <td>{unit.assetTag}</td>

                        <td>
                          <span
                            className={`status-badge with-dot ${unit.condition.toLowerCase()}`}
                          >
                            {unit.condition}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`status-badge with-dot ${unit.status.toLowerCase()}`}
                          >
                            {unit.status}
                          </span>
                        </td>

                        <td>
                          {hasConflict ? (
                            <span className="status-badge with-dot none">
                              Already in draft
                            </span>
                          ) : (
                            <span className="status-badge with-dot available">
                              Available
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Selection summary */}

          <div className="rental-selection-footer">
            <div>
              <strong>
                {selectedUnits.length}{" "}
                {selectedUnits.length === 1
                  ? "unit"
                  : "units"} selected
              </strong>

              <span>
                Estimated cost: {formatCurrency(estimatedCost)}
              </span>
            </div>

            <div className="rental-selection-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handleRefreshAvailability}
                disabled={
                  disabled ||
                  loading ||
                  refreshing ||
                  !selectedEquipment ||
                  !validDates
                }
                aria-label="Refresh equipment availability"
                title="Refresh equipment availability"
              >
                <RefreshCw
                  size={18}
                  className={refreshing ? "is-spinning" : ""}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={handleAddItems}
                disabled={
                  disabled ||
                  loading ||
                  refreshing ||
                  !validDates ||
                  !validDailyPrice ||
                  !availability ||
                  selectedUnits.length === 0 ||
                  estimatedCost === null
                }
              >
                <Plus size={18} aria-hidden="true" />
                Add selected units
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}