import {
  Wallet,
  AlertCircle,
  Info,
} from "lucide-react";

import PaymentStatusBadge from "./PaymentStatusBadge";

import { formatCurrency } from "../../utils/formatCurrency";

import {
  formatRentalDate,
  canRecordRentalPayment,
} from "../../utils/rentalUtils";

function FinancialRow({
  label,
  value,
  className = "",
}) {
  return (
    <div className={`rental-financial-row ${className}`}>
      <span>{label}</span>

      <strong>{formatCurrency(value)}</strong>
    </div>
  );
}

export default function RentalFinancialSummary({
  rental,
  disabled = false,
  onRecordPayment,
}) {
  const summary = rental.financialSummary;

  if (!summary) {
    return (
      <section className="rental-details-panel rental-financial-panel">
        <div className="rental-details-section-heading">
          <div>
            <h2>Financial summary</h2>
            <p>Financial information is unavailable.</p>
          </div>
        </div>
      </section>
    );
  }

  const hasOutstandingBalance =
    summary.outstandingBalance > 0;

  const hasRefundDue = summary.refundDue > 0;

  const canRecordPayment =
    canRecordRentalPayment(rental);

  return (
    <section className="rental-details-panel rental-financial-panel">
      {/* Heading */}

      <div className="rental-details-section-heading">
        <div>
          <h2>Financial summary</h2>

          <p>
            {summary.isFinalized
              ? "Finalized costs"
              : "Estimated costs"}
            {" · As of "}
            {formatRentalDate(summary.calculatedAsOf)}
          </p>
        </div>

        <PaymentStatusBadge
          status={summary.paymentStatus}
        />
      </div>

      {/* Rental costs */}

      <div className="rental-financial-group">
        <FinancialRow
          label="Base cost"
          value={summary.baseCost}
        />

        <FinancialRow
          label="Late fees"
          value={summary.totalLateFee}
        />

        <FinancialRow
          label="Damage fees"
          value={summary.totalDamageFee}
        />

        <FinancialRow
          label="Total cost"
          value={summary.totalCost}
          className="rental-financial-total"
        />
      </div>

      {/* Payment breakdown */}

      <div className="rental-financial-group">
        <FinancialRow
          label="Total payments"
          value={summary.totalPayments}
        />

        <FinancialRow
          label="Total refunds"
          value={-summary.totalRefunds || 0}
        />

        <FinancialRow
          label="Net payments"
          value={summary.netPayments}
          className="rental-financial-net"
        />
      </div>

      {/* Outstanding balance */}

      <div
        className={`rental-financial-balance ${hasOutstandingBalance ? "outstanding" : "settled"
          }`}
      >
        <span>Outstanding balance</span>

        <strong>
          {formatCurrency(summary.outstandingBalance)}
        </strong>
      </div>

      {/* Refund due */}

      {hasRefundDue && (
        <div className="rental-financial-refund-due">
          <AlertCircle size={20} aria-hidden="true" />

          <div>
            <span>Refund due</span>

            <strong>
              {formatCurrency(summary.refundDue)}
            </strong>

            <p>
              Record a refund against an original
              payment in the payment history.
            </p>
          </div>
        </div>
      )}

      {/* Estimated cost notice */}

      {!summary.isFinalized && (
        <div className="rental-financial-notice">
          <Info size={17} aria-hidden="true" />

          <span>
            Costs may change due to extensions, late
            returns, damage fees or cancellations.
          </span>
        </div>
      )}

      {/* Record payment */}

      <button
        type="button"
        className="primary-button rental-record-payment"
        disabled={
          disabled ||
          !canRecordPayment ||
          !onRecordPayment
        }
        onClick={() => onRecordPayment?.()}
      >
        <Wallet size={18} aria-hidden="true" />
        Record payment
      </button>
    </section>
  );
}