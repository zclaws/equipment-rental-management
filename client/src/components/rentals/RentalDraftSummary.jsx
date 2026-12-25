import {
  ClipboardCheck,
  LoaderCircle,
  Info,
} from "lucide-react";

import { formatCurrency } from "../../utils/formatCurrency";

import {
  calculateDraftTotal,
  countUniqueDraftUnits,
} from "../../utils/rentalUtils";

export default function RentalDraftSummary({
  items,
  canSubmit,
  submitting = false,
  onCancel,
  onSubmit,
}) {
  const totalCost = calculateDraftTotal(items);

  const uniqueUnits = countUniqueDraftUnits(items);

  return (
    <section className="rental-create-panel">
      <div className="rental-section-heading">
        <h2>Rental summary</h2>
        <p>
          Review the estimated cost before creating the rental.
        </p>
      </div>

      <div className="rental-summary-details">
        <div className="rental-summary-row">
          <span>Total rental items</span>
          <strong>{items.length}</strong>
        </div>

        <div className="rental-summary-row">
          <span>Unique equipment units</span>
          <strong>{uniqueUnits}</strong>
        </div>

        <div className="rental-summary-row">
          <span>Estimated base cost</span>
          <strong>{formatCurrency(totalCost)}</strong>
        </div>
      </div>

      <div className="rental-summary-total">
        <span>Estimated total</span>

        <strong>{formatCurrency(totalCost)}</strong>
      </div>

      <div className="rental-summary-notice">
        <Info size={18} aria-hidden="true" />

        <span>
          Final pricing and equipment availability are
          confirmed when the rental is created.
          Payments and checkout can be managed afterward.
        </span>
      </div>

      <div className="rental-summary-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>

        <button
          type="button"
          className="primary-button"
          onClick={onSubmit}
          disabled={!canSubmit || submitting}
        >
          {submitting ? (
            <LoaderCircle
              size={18}
              className="is-spinning"
              aria-hidden="true"
            />
          ) : (
            <ClipboardCheck
              size={18}
              aria-hidden="true"
            />
          )}

          {submitting
            ? "Creating Rental..."
            : "Create Rental"}
        </button>
      </div>
    </section>
  );
}