import { useEffect, useRef, useState } from "react";

import {
  X,
  XCircle,
  Package,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import RentalCancellationFields from "./RentalCancellationFields";
import RentalCancellationSummary from "./RentalCancellationSummary";

import {
  cancelRental,
} from "../../../services/rentalApi";

import {
  canCancelEntireRental,
  formatRentalDate,
  calculateCancellationEstimate,
  RENTAL_CANCELLATION_REASONS,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const MAX_NOTES_LENGTH = 1000;

export default function CancelRentalDialog({
  rental,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // =========================
  // Cancellation eligibility
  // =========================

  const isEligible =
    canCancelEntireRental(rental);

  const itemsToCancel =
    rental.rentalItems.filter(
      (item) => item.status === "Reserved"
    );

  const estimate = calculateCancellationEstimate(
    rental,
    itemsToCancel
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

  const canSubmit =
    isEligible &&
    itemsToCancel.length > 0 &&
    validReason &&
    validNotes &&
    confirmed &&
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
      reason,
      notes: notes.trim() || null,
    };

    let result;

    try {
      result = await cancelRental(
        rental.id,
        request
      );
    } catch (err) {
      setError(
        err.message ||
        "Failed to cancel rental."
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
      aria-labelledby="cancel-rental-title"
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

            <h2 id="cancel-rental-title">
              Cancel entire rental
            </h2>

            <p>
              Cancel this rental and all remaining reservations.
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
          {/* Cancellation warning */}

          <div className="rental-cancellation-warning">
            <AlertTriangle size={20} aria-hidden="true" />

            <div>
              <strong>
                This action cannot be undone
              </strong>

              <p>
                Cancelling this rental will cancel
                all remaining reservations and
                permanently close the rental.
                The rental cannot be reopened.
              </p>
            </div>
          </div>

          {!isEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} aria-hidden="true" />

              <span>
                This rental is not eligible for
                entire rental cancellation.
                Only rentals containing reserved
                and cancelled items can be cancelled.
              </span>
            </div>
          )}

          {/* Items to cancel */}

          <div className="rental-cancellation-section">
            <h3>
              Items to be cancelled ({itemsToCancel.length})
            </h3>

            <div className="rental-cancellation-list">
              {itemsToCancel.map((item) => (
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
            disabled={submitting || !isEligible}
          />

          {/* Resulting rental status */}

          {isEligible && (
            <div className="rental-cancellation-status">
              <div>
                <strong>
                  Resulting rental status
                </strong>

                <span>
                  No outstanding rental items remaining
                </span>
              </div>

              <span className="status-badge with-dot cancelled">
                Cancelled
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
              disabled={submitting || !isEligible}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setError("");
              }}
            />

            <span>
              I confirm that I want to cancel this
              entire rental and all remaining
              reservations.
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
              : "Cancel entire rental"}
          </button>
        </div>
      </form>
    </dialog>
  );
}