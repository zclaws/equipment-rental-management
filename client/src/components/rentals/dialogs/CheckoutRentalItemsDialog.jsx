import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  LogOut,
  LoaderCircle,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

import {
  checkoutRentalItems,
} from "../../../services/rentalApi";

import {
  canCheckoutRentalItem,
  formatRentalDate,
} from "../../../utils/rentalUtils";

import "./RentalDialogs.css";

const CONDITIONS = [
  "Excellent",
  "Good",
  "Fair",
  "Poor",
  "Damaged",
];

const RENTABLE_CONDITIONS = [
  "Excellent",
  "Good",
  "Fair",
];

function isInspectionValid(inspection) {
  return (
    RENTABLE_CONDITIONS.includes(
      inspection.checkoutCondition
    ) &&
    inspection.confirmInspection &&
    inspection.checkoutNotes.length <= 1000
  );
}

// =========================
// Individual inspection card
// =========================

function CheckoutInspectionCard({
  item,
  inspection,
  disabled,
  onChange,
}) {
  const isRentable = RENTABLE_CONDITIONS.includes(
    inspection.checkoutCondition
  );

  const isReady = isInspectionValid(inspection);

  return (
    <div className="rental-inspection-card">
      <div className="rental-inspection-header">
        <div className="rental-dialog-equipment-icon">
          <Package size={24} aria-hidden="true" />
        </div>

        <div className="rental-dialog-equipment-info">
          <strong>{item.equipmentName}</strong>

          <span className="rental-asset-link">
            {item.assetTag}
          </span>
        </div>

        {isReady && (
          <CheckCircle
            size={22}
            className="rental-inspection-ready"
            aria-label="Inspection complete"
          />
        )}
      </div>

      {/* Reservation information */}

      <div className="rental-inspection-information">
        <div>
          <span>Reservation period</span>

          <strong>
            {formatRentalDate(item.startDate)}
            {" – "}
            {formatRentalDate(item.dueDate)}
          </strong>
        </div>

        <div>
          <span>Current recorded condition</span>

          <strong>
            {item.equipmentUnitCondition ?? "—"}
          </strong>
        </div>
      </div>

      {/* Checkout condition */}

      <div className="rental-dialog-field">
        <label htmlFor={`checkout-condition-${item.id}`}>
          Checkout condition *
        </label>

        <select
          id={`checkout-condition-${item.id}`}
          value={inspection.checkoutCondition}
          disabled={disabled}
          required
          onChange={(event) =>
            onChange("checkoutCondition", event.target.value)
          }
        >
          <option value="">Select condition</option>

          {CONDITIONS.map((condition) => (
            <option key={condition} value={condition}>
              {condition}
            </option>
          ))}
        </select>
      </div>

      {!isRentable && inspection.checkoutCondition && (
        <div className="rental-dialog-warning">
          <AlertTriangle size={18} />

          <span>
            Equipment in Poor or Damaged condition
            cannot be checked out. Update its condition
            and maintenance status through equipment
            management if necessary.
          </span>
        </div>
      )}

      {/* Inspection notes */}

      <div className="rental-dialog-field">
        <label htmlFor={`checkout-notes-${item.id}`}>
          Inspection notes
        </label>

        <textarea
          id={`checkout-notes-${item.id}`}
          rows={3}
          maxLength={1000}
          value={inspection.checkoutNotes}
          disabled={disabled}
          placeholder="Enter inspection observations..."
          onChange={(event) =>
            onChange("checkoutNotes", event.target.value)
          }
        />

        <span className="rental-dialog-counter">
          {inspection.checkoutNotes.length} / 1000
        </span>
      </div>

      {/* Inspection confirmation */}

      <label className="rental-inspection-confirmation">
        <input
          type="checkbox"
          checked={inspection.confirmInspection}
          disabled={disabled || !isRentable}
          onChange={(event) =>
            onChange("confirmInspection", event.target.checked)
          }
        />

        <span>
          I confirm that this equipment has been inspected.
        </span>
      </label>
    </div>
  );
}

// =========================
// Batch checkout dialog
// =========================

export default function CheckoutRentalItemsDialog({
  rental,
  items,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [inspections, setInspections] = useState(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        {
          checkoutCondition: "",
          checkoutNotes: "",
          confirmInspection: false,
        },
      ])
    )
  );

  // =========================
  // Validation
  // =========================

  const allItemsEligible =
    items.length > 0 &&
    items.every((item) =>
      canCheckoutRentalItem(item, rental)
    );

  const readyCount = items.filter((item) =>
    isInspectionValid(inspections[item.id])
  ).length;

  const canSubmit =
    allItemsEligible &&
    readyCount === items.length &&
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
  // Inspection changes
  // =========================

  function handleInspectionChange(itemId, field, value) {
    setInspections((previous) => {
      const updatedInspection = {
        ...previous[itemId],
        [field]: value,
      };

      // Require confirmation again if condition changes.
      if (field === "checkoutCondition") {
        updatedInspection.confirmInspection = false;
      }

      return {
        ...previous,
        [itemId]: updatedInspection,
      };
    });

    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit checkout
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

      items: items.map((item) => ({
        rentalItemId: item.id,

        checkoutCondition:
          inspections[item.id].checkoutCondition,

        checkoutNotes:
          inspections[item.id].checkoutNotes.trim() || null,

        confirmInspection:
          inspections[item.id].confirmInspection,
      })),
    };

    let result;

    try {
      result = await checkoutRentalItems(request);
    } catch (err) {
      setError(
        err.message || "Failed to checkout equipment."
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
      className="rental-dialog rental-dialog-wide"
      aria-labelledby="checkout-rental-items-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* Header */}

        <div className="rental-dialog-header">
          <div>
            <h2 id="checkout-rental-items-title">
              Checkout equipment
            </h2>

            <p>
              {rental.rentalReference}
              {" · "}
              {items.length} selected{" "}
              {items.length === 1 ? "item" : "items"}
            </p>
          </div>

          <button
            type="button"
            className="rental-dialog-close"
            aria-label="Close checkout dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}

        <div className="rental-dialog-body">
          <p className="rental-dialog-description">
            Inspect each equipment unit before handing
            it over to the customer. All selected items
            must pass inspection before checkout.
          </p>

          {!allItemsEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={20} />

              <span>
                One or more selected items are no longer
                eligible for checkout. Close this dialog
                and refresh the rental.
              </span>
            </div>
          )}

          <div className="rental-inspection-list">
            {items.map((item) => (
              <CheckoutInspectionCard
                key={item.id}
                item={item}
                inspection={inspections[item.id]}
                disabled={submitting}
                onChange={(field, value) =>
                  handleInspectionChange(
                    item.id,
                    field,
                    value
                  )
                }
              />
            ))}
          </div>

          {error && (
            <div
              className="rental-dialog-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="rental-dialog-footer">
          <span className="rental-inspection-progress">
            {readyCount} of {items.length} items ready
          </span>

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
              />
            ) : (
              <LogOut size={17} />
            )}

            {submitting
              ? "Checking out..."
              : `Checkout ${items.length} ${
                  items.length === 1 ? "Item" : "Items"
                }`}
          </button>
        </div>
      </form>
    </dialog>
  );
}