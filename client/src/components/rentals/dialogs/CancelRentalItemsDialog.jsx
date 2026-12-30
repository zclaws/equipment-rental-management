import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  XCircle,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import RentalCancellationFields from
  "./RentalCancellationFields";

import RentalCancellationSummary from
  "./RentalCancellationSummary";

import {
  cancelRentalItems,
} from "../../../services/rentalApi";

import {
  canCancelRentalItem,
  formatRentalDate,
  calculateCancellationEstimate,
  RENTAL_CANCELLATION_REASONS,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const MAX_NOTES_LENGTH = 1000;

export default function CancelRentalItemsDialog({
  rental,
  items,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  // =========================
  // Eligibility and validation
  // =========================

  const allItemsEligible =
    items.length > 0 &&
    items.every((item) =>
      canCancelRentalItem(item, rental)
    );

  const validReason =
    RENTAL_CANCELLATION_REASONS.some(
      (option) => option.value === reason
    );

  const validNotes =
    notes.length <= MAX_NOTES_LENGTH &&
    (
      reason !== "Other" ||
      notes.trim().length > 0
    );

  const estimate = calculateCancellationEstimate(
    rental,
    items
  );

  const canSubmit =
    allItemsEligible &&
    validReason &&
    validNotes &&
    confirmed &&
    estimate !== null &&
    !submitting;

  // =========================
  // Parent rental status
  // =========================

  const selectedIds = new Set(
    items.map((item) => item.id)
  );

  const remainingItems =
    rental.rentalItems.filter(
      (item) =>
        !selectedIds.has(item.id) &&
        (
          item.status === "Reserved" ||
          item.status === "Active"
        )
    );

  const hasReturnedItems =
    rental.rentalItems.some(
      (item) => item.status === "Returned"
    );

  const resultingStatus =
    remainingItems.length > 0
      ? "Active"
      : hasReturnedItems
        ? "Completed"
        : "Cancelled";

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

  function handleReasonChange(value) {
    setReason(value);
    setConfirmed(false);
    setError("");
  }

  function handleNotesChange(value) {
    setNotes(value);
    setConfirmed(false);
    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit cancellation
  // =========================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError("");

    const request = {
      rentalId: rental.id,

      rentalItemIds: items.map(
        (item) => item.id
      ),

      reason,

      notes: notes.trim() || null,
    };

    let result;

    try {
      result = await cancelRentalItems(request);
    } catch (err) {
      setError(
        err.message ||
        "Failed to cancel rental items."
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
      aria-labelledby="cancel-rental-items-title"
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

            <h2 id="cancel-rental-items-title">
              Cancel rental items
            </h2>

            <p>
              Cancel the selected equipment reservations.
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close cancellation dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}

        <div className="dialog-body">
          <div className="rental-cancellation-warning">
            <AlertTriangle size={20} />

            <div>
              <strong>
                This action cannot be undone
              </strong>

              <p>
                Cancelled reservations cannot be
                restored. Their equipment will be
                released for other reservations.
              </p>
            </div>
          </div>

          {!allItemsEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                One or more selected rental items
                are not eligible for cancellation.
              </span>
            </div>
          )}

          {/* Selected rental items */}

          <div className="rental-cancellation-section">
            <h3>Selected rental items</h3>

            <div className="rental-cancellation-list">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rental-cancellation-item"
                >
                  <div className="rental-cancellation-item-icon">
                    <Package size={20} aria-hidden="true" />
                  </div>

                  <div className="rental-cancellation-item-info">
                    <strong>
                      {item.equipmentName}
                    </strong>

                    <span>{item.assetTag}</span>

                    <span>
                      {formatRentalDate(
                        item.startDate
                      )}
                      {" – "}
                      {formatRentalDate(
                        item.dueDate
                      )}
                    </span>
                  </div>

                  <div className="rental-cancellation-item-meta">
                    <span
                      className={`status-badge with-dot ${item.displayStatus.toLowerCase()
                        }`}
                    >
                      {item.displayStatus}
                    </span>

                    <strong>
                      {formatCurrency(
                        item.cost?.totalCost
                      )}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cancellation fields */}

          <RentalCancellationFields
            reason={reason}
            notes={notes}
            onReasonChange={handleReasonChange}
            onNotesChange={handleNotesChange}
            disabled={
              submitting || !allItemsEligible
            }
          />

          {/* Parent rental status preview */}

          {allItemsEligible && (
            <div className="rental-cancellation-status">
              <div>
                <strong>Resulting rental status</strong>

                <span>
                  {remainingItems.length} outstanding{" "}
                  {remainingItems.length === 1
                    ? "item"
                    : "items"}{" "}
                  remaining
                </span>
              </div>

              <span
                className={`status-badge with-dot ${resultingStatus.toLowerCase()
                  }`}
              >
                {resultingStatus}
              </span>
            </div>
          )}

          {/* Financial adjustment */}

          <RentalCancellationSummary
            estimate={estimate}
          />

          {/* Explicit confirmation */}

          <label className="rental-cancellation-confirmation">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={
                submitting || !allItemsEligible
              }
              onChange={(event) => {
                setConfirmed(
                  event.target.checked
                );

                setError("");
              }}
            />

            <span>
              I confirm the cancellation of{" "}
              {items.length === 1
                ? "this selected rental item"
                : "these selected rental items"}
              .
            </span>
          </label>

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
            Go back
          </button>

          <button
            type="submit"
            className="rental-cancellation-button"
            disabled={!canSubmit}
          >
            {submitting ? (
              <LoaderCircle
                size={17}
                className="is-spinning"
                aria-hidden="true"
              />
            ) : (
              <XCircle
                size={17}
                aria-hidden="true"
              />
            )}

            {submitting
              ? "Cancelling..."
              : `Cancel ${items.length} ${items.length === 1 ? "item" : "items"
              }`}
          </button>
        </div>
      </form>
    </dialog>
  );
}