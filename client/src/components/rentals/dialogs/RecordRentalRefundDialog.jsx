import { useEffect, useRef, useState } from "react";

import {
  X,
  Receipt,
  RotateCcw,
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
  recordRentalRefund,
} from "../../../services/rentalApi";

import {
  canRecordRentalRefund,
  getMaximumRefundAmount,
  getPaymentMethodLabel,
  formatRentalTimestamp,
  isValidPaymentAmount,
  isValidMoneyAmount,
  calculateRefundEstimate,
  RENTAL_PAYMENT_METHODS,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const MAX_REASON_LENGTH = 1000;

export default function RecordRentalRefundDialog({
  rental,
  payment,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const financialSummary = rental.financialSummary;

  const refundDue =
    financialSummary?.refundDue;

  const remainingRefundableAmount =
    payment.remainingRefundableAmount;

  const validRefundLimits =
    isValidMoneyAmount(refundDue) &&
    isValidMoneyAmount(remainingRefundableAmount);

  const maximumRefundAmount =
    validRefundLimits
      ? getMaximumRefundAmount(rental, payment)
      : null;

  const [amount, setAmount] = useState("");

  const [method, setMethod] = useState(
    payment.method ?? ""
  );

  const [reason, setReason] = useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  // =========================
  // Eligibility and validation
  // =========================

  const isEligible =
    canRecordRentalRefund(rental, payment);

  const validAmount =
    isValidPaymentAmount(
      amount,
      maximumRefundAmount
    );

  const validMethod =
    RENTAL_PAYMENT_METHODS.some(
      (option) => option.value === method
    );

  const validReason =
    reason.trim().length > 0 &&
    reason.length <= MAX_REASON_LENGTH;

  const estimate =
    isEligible && validAmount
      ? calculateRefundEstimate(
        rental,
        payment,
        amount
      )
      : null;

  const validEstimate =
    estimate !== null;

  const canSubmit =
    isEligible &&
    validAmount &&
    validMethod &&
    validReason &&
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
  // Submit refund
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
      reason: reason.trim(),
    };

    let result;

    try {
      result = await recordRentalRefund(
        payment.id,
        request
      );
    } catch (err) {
      setError(
        err.message ||
        "Failed to record refund."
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
      aria-labelledby="record-refund-title"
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
            <h2 id="record-refund-title">
              Record refund
            </h2>

            <p>Record a refund issued to the customer.</p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close refund dialog"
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
                {!validRefundLimits
                  ? "Refund information is unavailable. Refresh the rental details before recording a refund."
                  : "This payment is not currently eligible for a refund."}
              </span>
            </div>
          )}

          {/* Original payment */}

          <div className="rental-refund-original-payment">
            <div className="rental-refund-payment-heading">
              <div className="rental-refund-payment-icon">
                <Receipt size={22} aria-hidden="true" />
              </div>

              <div className="rental-refund-payment-identity">
                <strong>
                  Original payment #{payment.id}
                </strong>

                <span>
                  {getPaymentMethodLabel(
                    payment.method
                  )}
                </span>

                <span>
                  {formatRentalTimestamp(
                    payment.paidAt
                  )}
                </span>
              </div>

              <strong className="rental-refund-payment-amount">
                {formatCurrency(payment.amount)}
              </strong>
            </div>

            <div className="rental-refund-payment-breakdown">
              <div className="rental-return-summary-row">
                <span>Previously refunded</span>

                <strong>
                  {formatCurrency(
                    payment.totalRefunded
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>Remaining refundable</span>

                <strong>
                  {formatCurrency(
                    payment.remainingRefundableAmount
                  )}
                </strong>
              </div>
            </div>
          </div>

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

            <div className="rental-return-summary-row">
              <span>Rental refund due</span>

              <strong className="rental-refund-due-amount">
                {formatCurrency(refundDue)}
              </strong>
            </div>

            <div className="rental-payment-overview-balance rental-refund-maximum">
              <div>
                <span>
                  Maximum refund for this payment
                </span>

                <strong>
                  {formatCurrency(
                    maximumRefundAmount
                  )}
                </strong>
              </div>

              <RotateCcw size={26} aria-hidden="true" />
            </div>
          </div>

          {/* Refund amount */}

          <RentalMoneyAmountField
            amount={amount}
            maximumAmount={maximumRefundAmount}
            onAmountChange={handleAmountChange}
            disabled={submitting || !isEligible}
            label="Refund amount"
            shortcutLabel="Maximum refund"
          />

          {/* Refund method */}

          <RentalPaymentMethodField
            method={method}
            onMethodChange={handleMethodChange}
            disabled={submitting || !isEligible}
            label="Refund method"
          />

          {/* Refund reason */}

          <div className="form-field">
            <label htmlFor="refund-reason">
              Refund reason *
            </label>

            <textarea
              id="refund-reason"
              rows={3}
              maxLength={MAX_REASON_LENGTH}
              value={reason}
              required
              disabled={submitting || !isEligible}
              placeholder="Explain why this refund was issued..."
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

          {/* Refund summary */}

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
                A valid refund estimate could not be calculated.
                Refresh the rental details before recording a refund.
              </span>
            </div>
          )}

          {validEstimate && (
            <div className="rental-return-summary">
              <h3>Refund summary</h3>

              <div className="rental-return-summary-row">
                <span>Refund amount</span>

                <strong>
                  {formatCurrency(
                    estimate.refundAmount
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>Updated total refunds</span>

                <strong>
                  {formatCurrency(
                    estimate.updatedTotalRefunds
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

              <div className="rental-return-summary-row">
                <span>
                  Remaining refundable on payment
                </span>

                <strong>
                  {formatCurrency(
                    estimate.remainingPaymentRefundable
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-total">
                <span>Remaining rental refund due</span>

                <strong>
                  {formatCurrency(
                    estimate.remainingRefundDue
                  )}
                </strong>
              </div>

              <div className="rental-return-summary-row">
                <span>Resulting payment status</span>

                <PaymentStatusBadge
                  status={estimate.paymentStatus}
                />
              </div>
            </div>
          )}

          {/* Manual refund notice */}

          <div className="rental-payment-notice">
            <Info size={18} aria-hidden="true" />

            <div>
              <strong>Manual refund record</strong>

              <p>
                Only record refunds that have
                already been issued. This action
                does not transfer money to the
                customer. Recorded refunds cannot
                be edited or deleted.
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
              <RotateCcw size={17} aria-hidden="true" />
            )}

            {submitting
              ? "Recording..."
              : "Record refund"}
          </button>
        </div>
      </form>
    </dialog>
  );
}