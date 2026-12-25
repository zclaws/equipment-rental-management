import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  LogIn,
  LoaderCircle,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

import {
  returnRentalItems,
} from "../../../services/rentalApi";

import {
  canReturnRentalItem,
  formatRentalDate,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

const CONDITIONS = [
  "Excellent",
  "Good",
  "Fair",
  "Poor",
  "Damaged",
];

// =========================
// Return validation helpers
// =========================

function hasDeteriorated(item, returnCondition) {
  const checkoutIndex = CONDITIONS.indexOf(
    item.checkoutCondition
  );

  const returnIndex = CONDITIONS.indexOf(
    returnCondition
  );

  return (
    checkoutIndex !== -1 &&
    returnIndex !== -1 &&
    returnIndex > checkoutIndex
  );
}

function requiresMaintenance(inspection) {
  return (
    inspection.maintenanceRequiredOnReturn ||
    ["Poor", "Damaged"].includes(
      inspection.returnCondition
    )
  );
}

function requiresReturnNotes(item, inspection) {
  return (
    requiresMaintenance(inspection) ||
    hasDeteriorated(item, inspection.returnCondition)
  );
}

function isValidDamageFee(value) {
  const amount = Number(value);

  return (
    value.trim() !== "" &&
    /^\d+(\.\d{1,2})?$/.test(value) &&
    Number.isFinite(amount) &&
    amount >= 0 &&
    amount <= Number.MAX_SAFE_INTEGER / 100
  );
}

function isInspectionValid(item, inspection) {
  if (!CONDITIONS.includes(inspection.returnCondition)) {
    return false;
  }

  if (
    requiresReturnNotes(item, inspection) &&
    !inspection.returnNotes.trim()
  ) {
    return false;
  }

  if (!isValidDamageFee(inspection.damageFee)) {
    return false;
  }

  if (
    Number(inspection.damageFee) > 0 &&
    !inspection.damageFeeReason.trim()
  ) {
    return false;
  }

  return (
    inspection.returnNotes.length <= 1000 &&
    inspection.damageFeeReason.length <= 1000
  );
}

// =========================
// Individual return inspection
// =========================

function ReturnInspectionCard({
  item,
  inspection,
  disabled,
  onChange,
}) {
  const deteriorated = hasDeteriorated(
    item,
    inspection.returnCondition
  );

  const forcedMaintenance = ["Poor", "Damaged"].includes(
    inspection.returnCondition
  );

  const maintenance = requiresMaintenance(inspection);

  const notesRequired = requiresReturnNotes(
    item,
    inspection
  );

  const isReady = isInspectionValid(item, inspection);

  const damageFee = Number(inspection.damageFee) || 0;

  const estimatedTotal =
    (item.cost?.totalCost ?? 0) -
    (item.cost?.damageFee ?? 0) +
    damageFee;

  return (
    <div className="rental-inspection-card">
      {/* Equipment identity */}

      <div className="rental-inspection-header">
        <div className="rental-dialog-equipment-icon">
          <Package size={24} />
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

      {/* Existing rental information */}

      <div className="rental-inspection-information">
        <div>
          <span>Checkout condition</span>
          <strong>{item.checkoutCondition ?? "—"}</strong>
        </div>

        <div>
          <span>Checkout date</span>
          <strong>
            {formatRentalDate(item.checkoutDate)}
          </strong>
        </div>

        <div>
          <span>Due date</span>
          <strong>
            {formatRentalDate(item.dueDate)}
          </strong>
        </div>

        <div>
          <span>Current rental cost</span>
          <strong>
            {formatCurrency(item.cost?.totalCost)}
          </strong>
        </div>
      </div>

      {/* Overdue warning */}

      {item.isOverdue && (
        <div className="rental-dialog-warning">
          <AlertTriangle size={18} />

          <span>
            This equipment is overdue. Applicable late
            fees will be finalized when it is returned.
          </span>
        </div>
      )}

      {/* Return condition */}

      <div className="rental-dialog-field">
        <label htmlFor={`return-condition-${item.id}`}>
          Return condition *
        </label>

        <select
          id={`return-condition-${item.id}`}
          value={inspection.returnCondition}
          disabled={disabled}
          required
          onChange={(event) =>
            onChange(
              "returnCondition",
              event.target.value
            )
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

      {deteriorated && (
        <div className="rental-dialog-warning">
          <AlertTriangle size={18} />

          <span>
            Equipment condition has deteriorated since
            checkout. Return notes are required.
          </span>
        </div>
      )}

      {/* Maintenance decision */}

      <label className="rental-inspection-confirmation">
        <input
          type="checkbox"
          checked={maintenance}
          disabled={disabled || forcedMaintenance}
          onChange={(event) =>
            onChange(
              "maintenanceRequiredOnReturn",
              event.target.checked
            )
          }
        />

        <span>Maintenance required</span>
      </label>

      {maintenance && (
        <div className="rental-dialog-warning">
          <AlertTriangle size={18} />

          <span>
            This equipment will be moved to Maintenance
            after return. Existing future reservations
            may require attention.
          </span>
        </div>
      )}

      {/* Return notes */}

      <div className="rental-dialog-field">
        <label htmlFor={`return-notes-${item.id}`}>
          Return notes {notesRequired ? "*" : ""}
        </label>

        <textarea
          id={`return-notes-${item.id}`}
          rows={3}
          maxLength={1000}
          value={inspection.returnNotes}
          required={notesRequired}
          disabled={disabled}
          placeholder="Describe the equipment condition..."
          onChange={(event) =>
            onChange("returnNotes", event.target.value)
          }
        />

        <span className="rental-dialog-counter">
          {inspection.returnNotes.length} / 1000
        </span>
      </div>

      {/* Damage fee */}

      <div className="rental-return-fees">
        <h3>Damage fee</h3>

        <div className="rental-dialog-field">
          <label htmlFor={`damage-fee-${item.id}`}>
            Damage fee (CAD)
          </label>

          <input
            id={`damage-fee-${item.id}`}
            type="number"
            min="0"
            max={Number.MAX_SAFE_INTEGER / 100}
            step="0.01"
            value={inspection.damageFee}
            disabled={disabled}
            required
            onChange={(event) =>
              onChange("damageFee", event.target.value)
            }
          />

          {!isValidDamageFee(inspection.damageFee) && (
            <span className="rental-dialog-field-error">
              Enter a valid non-negative amount with
              no more than two decimal places.
            </span>
          )}
        </div>

        {damageFee > 0 && (
          <div className="rental-dialog-field">
            <label htmlFor={`damage-reason-${item.id}`}>
              Damage fee reason *
            </label>

            <textarea
              id={`damage-reason-${item.id}`}
              rows={2}
              maxLength={1000}
              value={inspection.damageFeeReason}
              disabled={disabled}
              required
              placeholder="Explain the damage charge..."
              onChange={(event) =>
                onChange(
                  "damageFeeReason",
                  event.target.value
                )
              }
            />

            <span className="rental-dialog-counter">
              {inspection.damageFeeReason.length} / 1000
            </span>
          </div>
        )}
      </div>

      {/* Individual cost estimate */}

      <div className="rental-return-item-total">
        <span>Estimated final item cost</span>

        <strong>
          {formatCurrency(estimatedTotal)}
        </strong>
      </div>
    </div>
  );
}

// =========================
// Batch return dialog
// =========================

export default function ReturnRentalItemsDialog({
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
          returnCondition: "",
          returnNotes: "",
          maintenanceRequiredOnReturn: false,
          damageFee: "0",
          damageFeeReason: "",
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
      canReturnRentalItem(item, rental)
    );

  const readyCount = items.filter((item) =>
    isInspectionValid(item, inspections[item.id])
  ).length;

  const canSubmit =
    allItemsEligible &&
    readyCount === items.length &&
    !submitting;

  // =========================
  // Cost estimates
  // =========================

  const baseCost = items.reduce(
    (total, item) =>
      total + (item.cost?.baseCost ?? 0),
    0
  );

  const lateFees = items.reduce(
    (total, item) =>
      total + (item.cost?.totalLateFee ?? 0),
    0
  );

  const damageFees = items.reduce(
    (total, item) =>
      total +
      (isValidDamageFee(inspections[item.id].damageFee)
        ? Number(inspections[item.id].damageFee)
        : 0),
    0
  );

  const estimatedTotal =
    baseCost + lateFees + damageFees;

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
    setInspections((previous) => ({
      ...previous,
      [itemId]: {
        ...previous[itemId],
        [field]: value,
      },
    }));

    setError("");
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit return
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

      items: items.map((item) => {
        const inspection = inspections[item.id];

        const damageFee = Number(
          inspection.damageFee
        );

        return {
          rentalItemId: item.id,

          returnCondition:
            inspection.returnCondition,

          returnNotes:
            inspection.returnNotes.trim() || null,

          maintenanceRequiredOnReturn:
            requiresMaintenance(inspection),

          damageFee,

          damageFeeReason:
            damageFee > 0
              ? inspection.damageFeeReason.trim()
              : null,
        };
      }),
    };

    let result;

    try {
      result = await returnRentalItems(request);
    } catch (err) {
      setError(
        err.message || "Failed to return equipment."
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
      aria-labelledby="return-rental-items-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* Header */}

        <div className="rental-dialog-header">
          <div>
            <h2 id="return-rental-items-title">
              Return equipment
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
            aria-label="Close return dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}

        <div className="rental-dialog-body">
          <p className="rental-dialog-description">
            Inspect each returned equipment unit,
            record its condition, determine maintenance
            requirements and apply any necessary damage
            fees.
          </p>

          {!allItemsEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={20} />

              <span>
                One or more selected items are no longer
                eligible for return. Close this dialog
                and refresh the rental.
              </span>
            </div>
          )}

          <div className="rental-inspection-list">
            {items.map((item) => (
              <ReturnInspectionCard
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

          {/* Batch cost summary */}

          <div className="rental-return-summary">
            <h3>Return cost summary</h3>

            <div className="rental-return-summary-row">
              <span>Scheduled rental cost</span>
              <strong>
                {formatCurrency(baseCost)}
              </strong>
            </div>

            <div className="rental-return-summary-row">
              <span>Late fees</span>
              <strong>
                {formatCurrency(lateFees)}
              </strong>
            </div>

            <div className="rental-return-summary-row">
              <span>Damage fees</span>
              <strong>
                {formatCurrency(damageFees)}
              </strong>
            </div>

            <div className="rental-return-summary-total">
              <span>Estimated final cost</span>

              <strong>
                {formatCurrency(estimatedTotal)}
              </strong>
            </div>

            <p>
              This estimate covers the selected items
              only. Final costs are calculated by the
              server when the return is processed.
            </p>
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
              <LogIn size={17} />
            )}

            {submitting
              ? "Returning..."
              : `Return ${items.length} ${
                  items.length === 1 ? "Item" : "Items"
                }`}
          </button>
        </div>
      </form>
    </dialog>
  );
}