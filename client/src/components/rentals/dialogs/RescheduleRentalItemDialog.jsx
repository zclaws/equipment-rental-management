import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  CalendarDays,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import {
  rescheduleRentalItem,
} from "../../../services/rentalApi";

import {
  getBusinessToday,
  calculateRentalDays,
  calculateEstimatedCost,
  formatRentalDate,
  canRescheduleRentalItem,
  isValidRentalDate,
  isValidMoneyAmount,
  moneyToCents,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

export default function RescheduleRentalItemDialog({
  rental,
  item,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const today = getBusinessToday();

  const [startDate, setStartDate] = useState(
    item.startDate < today
      ? today
      : item.startDate
  );

  const [dueDate, setDueDate] = useState(
    item.dueDate < today
      ? today
      : item.dueDate
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // =========================
  // Eligibility and validation
  // =========================

  const isEligible =
    canRescheduleRentalItem(item, rental);

  const validDates =
    isValidRentalDate(startDate) &&
    isValidRentalDate(dueDate) &&
    startDate >= today &&
    dueDate >= startDate;

  const hasChanges =
    startDate !== item.startDate ||
    dueDate !== item.dueDate;

  // =========================
  // Cost calculations
  // =========================

  const currentDays = calculateRentalDays(
    item.startDate,
    item.dueDate
  );

  const newDays = validDates
    ? calculateRentalDays(startDate, dueDate)
    : 0;

  const currentCost =
    item.cost?.totalCost ??
    calculateEstimatedCost(
      item.dailyPrice,
      item.startDate,
      item.dueDate
    );

  const newCost = validDates
    ? calculateEstimatedCost(
      item.dailyPrice,
      startDate,
      dueDate
    )
    : null;

  const validCostEstimate =
    isValidMoneyAmount(currentCost) &&
    isValidMoneyAmount(newCost);

  const costDifference = validCostEstimate
    ? (
      moneyToCents(newCost) -
      moneyToCents(currentCost)
    ) / 100
    : null;

  const canSubmit =
    isEligible &&
    validDates &&
    hasChanges &&
    validCostEstimate &&
    !submitting;

  // =========================
  // Open dialog
  // =========================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // =========================
  // Date changes
  // =========================

  function handleStartDateChange(value) {
    setStartDate(value);

    if (value && dueDate < value) {
      setDueDate(value);
    }

    setError("");
  }

  function handleDueDateChange(value) {
    setDueDate(value);
    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit reschedule
  // =========================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    if (startDate < getBusinessToday()) {
      setError(
        "The new start date is no longer valid. Select today or a later date."
      );

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError("");

    const request = {
      startDate,
      dueDate,
    };

    let result;

    try {
      result = await rescheduleRentalItem(
        item.id,
        request
      );
    } catch (err) {
      setError(
        err.message ||
        "Failed to reschedule reservation."
      );

      submittingRef.current = false;
      setSubmitting(false);
      return;
    }

    submittingRef.current = false;
    setSubmitting(false);

    onSuccess(result);
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog-wide"
      aria-labelledby="reschedule-rental-item-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form
        className="dialog-layout"
        onSubmit={handleSubmit}
        aria-busy={submitting}
      >
        {/* Header */}

        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              RENTALS
            </span>

            <h2 id="reschedule-rental-item-title">
              Reschedule reservation
            </h2>

            <p>
              Select a new reservation period to reschedule
              this rental item.
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close reschedule dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}

        <div className="dialog-body">
          {/* Equipment identity */}

          <div className="rental-dialog-equipment">
            <div className="rental-dialog-equipment-icon">
              <Package size={24} />
            </div>

            <div className="rental-dialog-equipment-info">
              <strong>{item.equipmentName}</strong>

              <span className="rental-asset-link">
                {item.assetTag}
              </span>
            </div>

            <span
              className={`status-badge with-dot ${item.displayStatus.toLowerCase()
                }`}
            >
              {item.displayStatus}
            </span>
          </div>

          {!isEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                This reservation is not currently
                eligible for rescheduling.
              </span>
            </div>
          )}

          {/* Current reservation */}

          <div className="rental-inspection-information">
            <div>
              <span>Current start date</span>

              <strong>
                {formatRentalDate(item.startDate)}
              </strong>
            </div>

            <div>
              <span>Current due date</span>

              <strong>
                {formatRentalDate(item.dueDate)}
              </strong>
            </div>

            <div>
              <span>Current duration</span>

              <strong>
                {currentDays}{" "}
                {currentDays === 1 ? "day" : "days"}
              </strong>
            </div>

            <div>
              <span>Daily rental rate</span>

              <strong>
                {formatCurrency(item.dailyPrice)}
              </strong>
            </div>
          </div>

          {/* Expired reservation warning */}

          {item.isExpired && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                This reservation has expired. Select
                a new reservation period starting
                today or later.
              </span>
            </div>
          )}

          {/* New reservation dates */}

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="reschedule-start-date">
                New start date *
              </label>

              <input
                id="reschedule-start-date"
                type="date"
                min={today}
                value={startDate}
                required
                disabled={submitting || !isEligible}
                onChange={(event) =>
                  handleStartDateChange(
                    event.target.value
                  )
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="reschedule-due-date">
                New due date *
              </label>

              <input
                id="reschedule-due-date"
                type="date"
                min={startDate || today}
                value={dueDate}
                required
                disabled={submitting || !isEligible}
                onChange={(event) =>
                  handleDueDateChange(
                    event.target.value
                  )
                }
              />
            </div>
          </div>

          {!validDates && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                The start date must be today or later,
                and the due date must not be before
                the start date.
              </span>
            </div>
          )}

          {validDates && (
            <div className="rental-dialog-duration">
              <CalendarDays size={17} />

              <span>
                New rental duration: {newDays}{" "}
                {newDays === 1 ? "day" : "days"}
              </span>
            </div>
          )}

          {/* Cost adjustment */}

          {validDates && !validCostEstimate && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} aria-hidden="true" />

              <span>
                Unable to calculate the reservation cost
                adjustment. Close and reopen this dialog
                before trying again.
              </span>
            </div>
          )}

          <div className="rental-return-summary">
            <h3>Cost adjustment</h3>

            <div className="rental-return-summary-row">
              <span>Original daily rate</span>

              <strong>
                {formatCurrency(item.dailyPrice)}
              </strong>
            </div>

            <div className="rental-return-summary-row">
              <span>Current item cost</span>

              <strong>
                {formatCurrency(currentCost)}
              </strong>
            </div>

            <div className="rental-return-summary-row">
              <span>New estimated item cost</span>

              <strong>
                {validDates
                  ? formatCurrency(newCost)
                  : "—"}
              </strong>
            </div>

            <div className="rental-return-summary-total">
              <span>Cost difference</span>

              <strong
                className={
                  !validCostEstimate
                    ? ""
                    : costDifference > 0
                      ? "rental-cost-increase"
                      : costDifference < 0
                        ? "rental-cost-decrease"
                        : ""
                }
              >
                {validCostEstimate
                  ? `${costDifference > 0 ? "+" : ""}${formatCurrency(costDifference)}`
                  : "—"}
              </strong>
            </div>

            <p>
              The original daily rental rate and
              existing payments will remain unchanged.
              The server will recalculate the rental
              balance after rescheduling.
            </p>
          </div>

          <p className="rental-dialog-description">
            Equipment availability will be validated
            when the reservation is updated.
          </p>

          {error && (
            <div
              className="form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            disabled={submitting}
            onClick={handleClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={!canSubmit}
          >
            {submitting ? (
              <LoaderCircle
                size={17}
                className="is-spinning"
                aria-hidden="true"
              />
            ) : (
              <CalendarDays
                size={17}
                aria-hidden="true"
              />
            )}

            {submitting
              ? "Rescheduling..."
              : "Reschedule"}
          </button>
        </div>
      </form >
    </dialog >
  );
}