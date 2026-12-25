import {
  Banknote,
  CreditCard,
  ArrowLeftRight,
  Wallet,
  Receipt,
  RotateCcw,
} from "lucide-react";

import EmptyState from "../common/EmptyState";

import { formatCurrency } from "../../utils/formatCurrency";

import {
  formatRentalTimestamp,
  getPaymentMethodLabel,
  getMaximumRefundAmount,
  canRecordRentalRefund,
} from "../../utils/rentalUtils";

function PaymentIcon({ method }) {
  switch (method) {
    case "Cash":
      return <Banknote size={22} aria-hidden="true" />;

    case "DebitCard":
    case "CreditCard":
      return <CreditCard size={22} aria-hidden="true" />;

    case "ETransfer":
      return <ArrowLeftRight size={22} aria-hidden="true" />;

    default:
      return <Wallet size={22} aria-hidden="true" />;
  }
}

function RefundRecord({ refund }) {
  return (
    <div className="rental-refund-record">
      <div className="rental-refund-heading">
        <div className="rental-refund-identity">
          <RotateCcw size={15} aria-hidden="true" />

          <strong>Refund #{refund.id}</strong>
        </div>

        <strong className="rental-refund-amount">
          {formatCurrency(-refund.amount)}
        </strong>
      </div>

      <div className="rental-refund-meta">
        {getPaymentMethodLabel(refund.method)}
        {" · "}
        {formatRentalTimestamp(refund.refundedAt)}
      </div>

      <p className="rental-refund-reason">
        {refund.reason}
      </p>
    </div>
  );
}

function PaymentRecord({
  payment,
  rental,
  disabled,
  onRecordRefund,
}) {
  const refunds = payment.refunds ?? [];

  const hasRefunds = payment.totalRefunded > 0;

  const fullyRefunded =
    payment.remainingRefundableAmount === 0;

  const maximumRefund =
    getMaximumRefundAmount(rental, payment);

  const canRefund =
    canRecordRentalRefund(rental, payment);

  return (
    <article className="rental-payment-record">
      {/* Payment identity */}

      <div className="rental-payment-heading">
        <div className="rental-payment-icon">
          <PaymentIcon method={payment.method} />
        </div>
        
        <div className="rental-payment-identity">
          <strong>
            {getPaymentMethodLabel(payment.method)}
          </strong>

          <span>Payment #{payment.id}</span>

          <span>
            {formatRentalTimestamp(payment.paidAt)}
          </span>
        </div>

        <div className="rental-payment-amount">
          {formatCurrency(payment.amount)}
        </div>
      </div>

      {/* Payment notes */}

      {payment.notes && (
        <p className="rental-payment-notes">
          {payment.notes}
        </p>
      )}

      {/* Refund history */}

      {refunds.length > 0 && (
        <div className="rental-payment-refunds">
          {refunds.map((refund) => (
            <RefundRecord
              key={refund.id}
              refund={refund}
            />
          ))}
        </div>
      )}

      {/* Payment totals */}

      {hasRefunds && (
        <div className="rental-payment-breakdown">
          <div>
            <span>Total refunded</span>

            <strong>
              {formatCurrency(payment.totalRefunded)}
            </strong>
          </div>

          <div>
            <span>Net payment</span>

            <strong>
              {formatCurrency(
                payment.remainingRefundableAmount
              )}
            </strong>
          </div>
        </div>
      )}

      {/* Refund action */}

      <div className="rental-payment-footer">
        {fullyRefunded ? (
          <span className="status-badge none">
            Fully refunded
          </span>
        ) : hasRefunds ? (
          <span className="status-badge reserved">
            Partially refunded
          </span>
        ) : (
          <span className="status-badge paid">
            Recorded
          </span>
        )}

        {canRefund && (
          <button
            type="button"
            className="secondary-button"
            disabled={disabled || !onRecordRefund}
            title={`Maximum refund: ${formatCurrency(
              maximumRefund
            )}`}
            onClick={() =>
              onRecordRefund?.(payment)
            }
          >
            <RotateCcw
              size={16}
              aria-hidden="true"
            />

            Record Refund
          </button>
        )}
      </div>
    </article>
  );
}

export default function RentalPaymentHistory({
  rental,
  disabled = false,
  onRecordRefund,
}) {
  const payments = rental.payments ?? [];

  const refundCount = payments.reduce(
    (total, payment) =>
      total + (payment.refunds?.length ?? 0),
    0
  );

  return (
    <section className="rental-details-panel rental-payment-history">
      <div className="rental-details-section-heading">
        <div>
          <h2>Payment history</h2>

          <p>
            {payments.length}{" "}
            {payments.length === 1
              ? "payment"
              : "payments"}

            {" · "}

            {refundCount}{" "}
            {refundCount === 1
              ? "refund"
              : "refunds"}
          </p>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No payments recorded"
          description="Payments recorded for this rental will appear here."
        />
      ) : (
        <div className="rental-payment-list">
          {payments.map((payment) => (
            <PaymentRecord
              key={payment.id}
              payment={payment}
              rental={rental}
              disabled={disabled}
              onRecordRefund={onRecordRefund}
            />
          ))}
        </div>
      )}
    </section>
  );
}