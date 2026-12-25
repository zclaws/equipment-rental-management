import {
  calculateCancellationEstimate,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

export default function RentalCancellationSummary({
  rental,
  items,
}) {
  const estimate =
    calculateCancellationEstimate(rental, items);

  return (
    <div className="rental-return-summary">
      <h3>Estimated financial adjustment</h3>

      <div className="rental-return-summary-row">
        <span>Current rental total</span>

        <strong>
          {formatCurrency(estimate.currentTotal)}
        </strong>
      </div>

      <div className="rental-return-summary-row">
        <span>Cancelled item costs</span>

        <strong className="rental-cost-decrease">
          -{formatCurrency(estimate.cancelledCost)}
        </strong>
      </div>

      <div className="rental-return-summary-total">
        <span>Estimated updated total</span>

        <strong>
          {formatCurrency(estimate.updatedTotal)}
        </strong>
      </div>

      <div className="rental-return-summary-row">
        <span>Existing net payments</span>

        <strong>
          {formatCurrency(estimate.netPayments)}
        </strong>
      </div>

      <div className="rental-return-summary-row">
        <span>Estimated outstanding balance</span>

        <strong>
          {formatCurrency(
            estimate.outstandingBalance
          )}
        </strong>
      </div>

      {estimate.refundDue > 0 && (
        <div className="rental-cancellation-refund">
          <span>Estimated refund due</span>

          <strong>
            {formatCurrency(estimate.refundDue)}
          </strong>
        </div>
      )}

      <p>
        No cancellation fee will be charged.
        Existing payments remain unchanged.
        Any required refund must be recorded
        separately.
      </p>
    </div>
  );
}