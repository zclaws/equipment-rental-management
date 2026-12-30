import { useEffect, useRef, useState } from "react";

import {
  X,
  Wallet,
  AlertTriangle,
  LoaderCircle,
  Info,
} from "lucide-react";

import RentalPaymentMethodField from
  "./RentalPaymentMethodField";

import RentalMoneyAmountField from
  "./RentalMoneyAmountField";

import PaymentStatusBadge from
  "../PaymentStatusBadge";

import {
  recordRentalPayment,
} from "../../../services/rentalApi";

import {
  canRecordRentalPayment,
  isValidPaymentAmount,
  isValidMoneyAmount,
  calculatePaymentEstimate,
  RENTAL_PAYMENT_METHODS,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const MAX_NOTES_LENGTH = 1000;

export default function RecordRentalPaymentDialog({
  rental,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const financialSummary = rental.financialSummary;

  const outstandingBalance =
    financialSummary?.outstandingBalance;

  const validOutstandingBalance =
    isValidMoneyAmount(outstandingBalance);

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  // =========================
  // Eligibility and validation
  // =========================

  const isEligible =
    canRecordRentalPayment(rental);

  const validAmount =
    isValidPaymentAmount(
      amount,
      outstandingBalance
    );

  const validMethod =
    RENTAL_PAYMENT_METHODS.some(
      (option) => option.value === method
    );

  const validNotes =
    notes.length <= MAX_NOTES_LENGTH;

  const estimate =
    isEligible && validAmount
      ? calculatePaymentEstimate(rental, amount)
      : null;

  const validEstimate =
    estimate !== null &&
    estimate.paymentStatus !== "Overpaid";

  const canSubmit =
    isEligible &&
    validAmount &&
    validMethod &&
    validNotes &&
    validEstimate &&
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

  function handleAmountChange(value) {
    setAmount(value);
    setError("");
  }

  function handleMethodChange(value) {
    setMethod(value);
    setError("");
  }

  function handleNotesChange(value) {
    setNotes(value);
    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit payment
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
      amount: Number(amount),
      method,
      notes: notes.trim() || null,
    };

    let result;

    try {
      result = await recordRentalPayment(
        rental.id,
        request
      );
    } catch (err) {
      setError(
        err.message ||
        "Failed to record payment."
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
      className="dialog"
      aria-labelledby="record-payment-title"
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
            <h2 id="record-payment-title">
              Record payment
            </h2>

            <p>Record a payment received for this rental.</p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close payment dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}

        <div className="dialog-body">
          {!isEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle
                size={18}
                aria-hidden="true"
              />

              <span>
                {!validOutstandingBalance
                  ? "The outstanding balance is unavailable. Refresh the rental details before recording a payment."
                  : "This rental does not currently have an outstanding balance."}
              </span>
            </div>
          )}

          {/* Current financial information */}

          <div className="rental-payment-overview">
            <div className="rental-payment-overview-grid">
              <div>
                <span>Rental total</span>

                <strong>
                  {formatCurrency(
                    financialSummary?.totalCost
                  )}
                </strong>
              </div>

              <div>
                <span>Net payments</span>

                <strong>
                  {formatCurrency(
                    financialSummary?.netPayments
                  )}
                </strong>
              </div>
            </div>

            <div className="rental-payment-overview-balance">
              <div>
                <span>Outstanding balance</span>

                <strong>
                  {formatCurrency(
                    outstandingBalance
                  )}
                </strong>
              </div>

              <Wallet size={26} aria-hidden="true" />
            </div>
          </div>

          {/* Payment amount */}

          <RentalMoneyAmountField
            amount={amount}
            maximumAmount={outstandingBalance}
            onAmountChange={handleAmountChange}
            disabled={submitting || !isEligible}
          />

          {/* Payment method */}

          <RentalPaymentMethodField
            method={method}
            onMethodChange={handleMethodChange}
            disabled={submitting || !isEligible}
          />

          {/* Payment notes */}

          <div className="form-field">
            <label htmlFor="payment-notes">
              Payment notes (optional)
            </label>

            <textarea
              id="payment-notes"
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              value={notes}
              disabled={submitting || !isEligible}
              placeholder="Enter payment reference or additional notes..."
              onChange={(event) =>
                handleNotesChange(
                  event.target.value
                )
              }
            />

            <span className="form-character-count">
              {notes.length} / {MAX_NOTES_LENGTH}
            </span>
          </div>

          {/* Payment summary */}

          {isEligible && validAmount && !validEstimate && (
            <div
              className="rental-dialog-warning"
              role="alert"
            >
              <AlertTriangle
                size={18}
                aria-hidden="true"
              />

              <span>
                A valid payment estimate could not be calculated.
                Refresh the rental details before recording a payment.
              </span>
            </div>
          )}

          {validEstimate && (
            <div className="rental-return-summary">
              <h3>Payment summary</h3>

              <div className="rental-return-summary-row">
                <span>Payment amount</span>

                <strong>
                  {formatCurrency(
                    estimate.paymentAmount
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>Updated net payments</span>

                <strong>
                  {formatCurrency(
                    estimate.updatedNetPayments
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-total">
                <span>Remaining balance</span>

                <strong>
                  {formatCurrency(
                    estimate.remainingBalance
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>
                  Resulting payment status
                </span>

                <PaymentStatusBadge
                  status={estimate.paymentStatus}
                />
              </div>
            </div>
          )}

          {/* Manual payment notice */}

          <div className="rental-payment-notice">
            <Info size={18} aria-hidden="true" />

            <div>
              <strong>Manual payment record</strong>

              <p>
                Only record payments that have
                already been received. This action
                does not charge the customer or
                transfer money. Recorded payments
                cannot be edited or deleted.
              </p>
            </div>
          </div>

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
              <Wallet size={17} aria-hidden="true" />
            )}

            {submitting
              ? "Recording..."
              : "Record payment"}
          </button>
        </div>
      </form>
    </dialog>
  );
}