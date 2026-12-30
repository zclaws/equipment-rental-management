import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  CalendarPlus,
  CalendarDays,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import {
  extendRentalItem,
} from "../../../services/rentalApi";

import {
  getBusinessToday,
  addRentalDateDays,
  calculateExtensionEstimate,
  formatRentalDate,
  canExtendRentalItem,
  isValidRentalDate,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const MAX_REASON_LENGTH = 1000;

export default function ExtendRentalItemDialog({
  rental,
  item,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const today = getBusinessToday();
  const [openedOnDate] = useState(today);

  const businessDateChanged =
    today !== openedOnDate;

  const validCurrentDueDate =
    isValidRentalDate(item.dueDate);

  const isOverdue =
    validCurrentDueDate &&
    item.dueDate < today;

  const nextDueDate = addRentalDateDays(
    item.dueDate,
    1
  );

  const minimumDueDate = nextDueDate
    ? nextDueDate > today
      ? nextDueDate
      : today
    : "";

  const [newDueDate, setNewDueDate] =
    useState(minimumDueDate);

  const [reason, setReason] = useState("");

  const [
    confirmOverdueExtension,
    setConfirmOverdueExtension,
  ] = useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  // =========================
  // Eligibility and validation
  // =========================

  const isEligible =
    validCurrentDueDate &&
    Boolean(nextDueDate) &&
    canExtendRentalItem(item, rental);

  const validDueDate =
    validCurrentDueDate &&
    Boolean(nextDueDate) &&
    isValidRentalDate(newDueDate) &&
    newDueDate > item.dueDate &&
    newDueDate >= today;

  const validReason =
    reason.length <= MAX_REASON_LENGTH &&
    (!isOverdue || reason.trim().length > 0);

  const validConfirmation =
    !isOverdue || confirmOverdueExtension;

  // =========================
  // Extension estimate
  // =========================

  const estimate = validDueDate
    ? calculateExtensionEstimate(
      item,
      newDueDate,
      today
    )
    : null;

  const canSubmit =
    isEligible &&
    validDueDate &&
    validReason &&
    validConfirmation &&
    estimate !== null &&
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
  // Field changes
  // =========================

  function handleDueDateChange(value) {
    setNewDueDate(value);
    setConfirmOverdueExtension(false);
    setError("");
  }

  function handleReasonChange(value) {
    setReason(value);
    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit extension
  // =========================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    // Ensure the business date has not changed since the extension estimate was calculated
    if (getBusinessToday() !== today) {
      setConfirmOverdueExtension(false);

      setError(
        "The business date has changed. " +
        "Close and reopen this dialog to review " +
        "the updated extension cost."
      );

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError("");

    const request = {
      newDueDate,

      reason: reason.trim() || null,

      confirmOverdueExtension:
        isOverdue && confirmOverdueExtension,
    };

    let result;

    try {
      result = await extendRentalItem(
        item.id,
        request
      );
    } catch (err) {
      setError(
        err.message ||
        "Failed to extend rental item."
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
      aria-labelledby="extend-rental-item-title"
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

            <h2 id="extend-rental-item-title">
              Extend rental item
            </h2>

            <p>
              Select a new due date to extend the rental period.
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close extension dialog"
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
              className={`status-badge with-dot ${isOverdue ? "overdue" : "borrowed"
                }`}
            >
              {isOverdue ? "Overdue" : "Borrowed"}
            </span>
          </div>

          {!isEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                This rental item is not currently
                eligible for an extension.
              </span>
            </div>
          )}

          {/* Current rental information */}

          <div className="rental-inspection-information">
            <div>
              <span>Current due date</span>

              <strong>
                {formatRentalDate(item.dueDate)}
              </strong>
            </div>

            <div>
              <span>Daily rental rate</span>

              <strong>
                {formatCurrency(item.dailyPrice)}
              </strong>
            </div>

            <div>
              <span>Late fee multiplier</span>

              <strong>
                {item.lateFeeMultiplier}×
              </strong>
            </div>

            <div>
              <span>Previous extensions</span>

              <strong>
                {item.extensionCount ?? 0}
              </strong>
            </div>
          </div>

          {/* Overdue warning */}

          {isOverdue && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={20} />

              <div>
                <strong>Overdue extension</strong>

                <p>
                  This rental item is overdue.
                  A historical late surcharge will
                  be calculated when the due date
                  is extended.
                </p>
              </div>
            </div>
          )}

          {/* New due date */}

          <div className="form-field">
            <label htmlFor="extension-due-date">
              New due date *
            </label>

            <input
              id="extension-due-date"
              type="date"
              min={minimumDueDate}
              value={newDueDate}
              required
              disabled={submitting || !isEligible}
              onChange={(event) =>
                handleDueDateChange(
                  event.target.value
                )
              }
            />
          </div>

          {!validDueDate && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                {!validCurrentDueDate
                  ? "The current rental due date is invalid."
                  : !nextDueDate
                    ? "A valid extension date cannot be calculated."
                    : "The new due date must be later than the current due date and cannot be before today."}
              </span>
            </div>
          )}

          {estimate && (
            <div className="rental-dialog-duration">
              <CalendarDays size={17} />

              <span>
                Additional rental duration:{" "}
                {estimate.additionalDays}{" "}
                {estimate.additionalDays === 1
                  ? "day"
                  : "days"}
              </span>
            </div>
          )}

          {/* Extension reason */}

          <div className="form-field">
            <label htmlFor="extension-reason">
              Extension reason{" "}
              {isOverdue ? "*" : "(optional)"}
            </label>

            <textarea
              id="extension-reason"
              rows={3}
              maxLength={MAX_REASON_LENGTH}
              value={reason}
              required={isOverdue}
              disabled={submitting || !isEligible}
              placeholder={
                isOverdue
                  ? "Explain why the overdue rental is being extended..."
                  : "Enter an optional reason for the extension..."
              }
              onChange={(event) =>
                handleReasonChange(
                  event.target.value
                )
              }
            />

            <span className="form-character-count">
              {reason.length} / {MAX_REASON_LENGTH}
            </span>
          </div>

          {/* Financial estimate */}

          {businessDateChanged && (
            <div
              className="rental-dialog-warning"
              role="alert"
            >
              <AlertTriangle size={18} aria-hidden="true" />

              <span>
                The business date has changed.
                Close and reopen this dialog to review
                the updated extension cost.
              </span>
            </div>
          )}

          {validDueDate &&
            estimate === null &&
            !businessDateChanged && (
              <div
                className="rental-dialog-warning"
                role="alert"
              >
                <AlertTriangle size={18} aria-hidden="true" />

                <span>
                  Unable to calculate the extension cost.
                  Close and reopen this dialog before
                  trying again.
                </span>
              </div>
            )}

          {estimate && !businessDateChanged && (
            <div className="rental-return-summary">
              <h3>Extension cost estimate</h3>

              <div className="rental-return-summary-row">
                <span>Current item cost</span>

                <strong>
                  {formatCurrency(
                    estimate.currentTotal
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>Additional base cost</span>

                <strong>
                  +{formatCurrency(
                    estimate.additionalBaseCost
                  )}
                </strong>
              </div>

              {isOverdue && (
                <>
                  <div className="rental-return-summary-row">
                    <span>
                      Historical overdue days
                    </span>

                    <strong>
                      {estimate.historicalOverdueDays}
                    </strong>
                  </div>

                  <div className="rental-return-summary-row">
                    <span>
                      New historical late surcharge
                    </span>

                    <strong>
                      +{formatCurrency(
                        estimate.newLateSurcharge
                      )}
                    </strong>
                  </div>

                  <div className="rental-return-summary-row">
                    <span>
                      Current provisional late fee removed
                    </span>

                    <strong>
                      -{formatCurrency(
                        estimate.currentLateFee
                      )}
                    </strong>
                  </div>
                </>
              )}

              <div className="rental-return-summary-row">
                <span>
                  Estimated change in total
                </span>

                <strong
                  className={
                    estimate.costDifference > 0
                      ? "rental-cost-increase"
                      : estimate.costDifference < 0
                        ? "rental-cost-decrease"
                        : ""
                  }
                >
                  {estimate.costDifference > 0
                    ? "+"
                    : ""}

                  {formatCurrency(
                    estimate.costDifference
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-total">
                <span>
                  Estimated new item cost
                </span>

                <strong>
                  {formatCurrency(
                    estimate.estimatedTotal
                  )}
                </strong>
              </div>

              <p>
                Existing payments and previous
                extension surcharges remain unchanged.
                The server will calculate the final
                updated rental balance.
              </p>
            </div>
          )}

          {/* Overdue confirmation */}

          {isOverdue && (
            <label className="rental-extension-confirmation">
              <input
                type="checkbox"
                checked={confirmOverdueExtension}
                disabled={submitting || !isEligible}
                onChange={(event) => {
                  setConfirmOverdueExtension(
                    event.target.checked
                  );

                  setError("");
                }}
              />

              <span>
                I confirm this overdue extension
                and acknowledge the historical
                late surcharge.
              </span>
            </label>
          )}

          <p className="rental-dialog-description">
            Equipment availability will be validated
            before the extension is approved.
            The extension cannot conflict with
            another reservation.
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
              <CalendarPlus
                size={17}
                aria-hidden="true"
              />
            )}

            {submitting
              ? "Extending..."
              : "Extend rental"}
          </button>
        </div>
      </form>
    </dialog>
  );
}