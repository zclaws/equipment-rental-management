import { useEffect, useRef, useState } from "react";
import { X, Info } from "lucide-react";

import {
  createEquipmentUnits,
  updateEquipmentUnit
} from "../../services/equipmentApi";

import "./EquipmentForm.css";

function EquipmentUnitForm({
  equipment,
  unit = null,
  onClose,
  onSuccess
}) {
  const isEditing = unit !== null;
  const dialogRef = useRef(null);

  const [formData, setFormData] = useState({
    quantity: 1,
    condition: unit?.condition ?? "Good",
    purchaseDate: unit?.purchaseDate ?? "",
    purchasePrice: unit?.purchasePrice ?? "",
    notes: unit?.notes ?? ""
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  // Calculated inventory summary
  const quantity = Math.max(0, Number(formData.quantity) || 0);

  const requiresMaintenance =
    formData.condition === "Poor" ||
    formData.condition === "Damaged";

  const availableQuantity = requiresMaintenance
    ? 0
    : quantity;

  const maintenanceQuantity = requiresMaintenance
    ? quantity
    : 0;

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    const requestedQuantity = Number(formData.quantity);

    // Validate quantity when adding units
    if (
      !isEditing &&
      (!Number.isInteger(requestedQuantity) ||
        requestedQuantity < 1 ||
        requestedQuantity > 100)
    ) {
      setError("Quantity must be between 1 and 100.");
      return;
    }

    // Validate purchase price
    const purchasePrice =
      formData.purchasePrice === ""
        ? null
        : Number(formData.purchasePrice);

    if (
      purchasePrice !== null &&
      (!Number.isFinite(purchasePrice) ||
        purchasePrice < 0 ||
        purchasePrice > 99999999.99)
    ) {
      setError("Please enter a valid purchase price.");
      return;
    }

    const request = {
      condition: formData.condition,
      purchaseDate: formData.purchaseDate || null,
      purchasePrice,
      notes: formData.notes.trim() || null
    };

    setSubmitting(true);

    try {
      if (isEditing) {
        await updateEquipmentUnit(unit.id, request);
      } else {
        await createEquipmentUnits({
          ...request,
          equipmentId: equipment.id,
          quantity: requestedQuantity
        });
      }

      onSuccess();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="equipment-form-dialog"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form
        className="equipment-form"
        onSubmit={handleSubmit}
      >
        {/* Form header */}
        <div className="equipment-form-header">
          <div>
            <span className="equipment-form-eyebrow">
              INVENTORY
            </span>

            <h2>
              {isEditing
                ? "Edit equipment unit"
                : "Add equipment units"}
            </h2>

            <p>
              {isEditing
                ? `Update information for ${unit.assetTag}.`
                : `Add physical units to ${equipment.name}.`}
            </p>
          </div>

          <button
            type="button"
            className="equipment-form-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close form"
          >
            <X size={22} />
          </button>
        </div>

        {/* Form body */}
        <div className="equipment-form-body">

          {/* Asset tag - edit mode only */}
          {isEditing && (
            <div className="equipment-form-field">
              <label htmlFor="assetTag">
                Asset tag
              </label>

              <input
                id="assetTag"
                value={unit.assetTag}
                className="equipment-form-readonly"
                readOnly
              />
            </div>
          )}

          {/* Quantity - add mode only */}
          {!isEditing && (
            <div className="equipment-form-field">
              <label htmlFor="quantity">
                Quantity
              </label>

              <input
                id="quantity"
                name="quantity"
                type="number"
                min="1"
                max="100"
                step="1"
                value={formData.quantity}
                onChange={handleChange}
                disabled={submitting}
                required
              />

              <span className="equipment-form-hint">
                Add up to 100 units at a time.
              </span>
            </div>
          )}

          {/* Condition */}
          <div className="equipment-form-field">
            <label htmlFor="condition">
              Condition
            </label>

            <select
              id="condition"
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              disabled={submitting}
              required
            >
              <option value="Excellent">
                Excellent
              </option>

              <option value="Good">
                Good
              </option>

              <option value="Fair">
                Fair
              </option>

              <option value="Poor">
                Poor
              </option>

              <option value="Damaged">
                Damaged
              </option>
            </select>
          </div>

          {/* Purchase information */}
          <div className="equipment-form-grid">

            <div className="equipment-form-field">
              <label htmlFor="purchaseDate">
                Purchase date
              </label>

              <input
                id="purchaseDate"
                name="purchaseDate"
                type="date"
                value={formData.purchaseDate}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="equipment-form-field">
              <label htmlFor="purchasePrice">
                {isEditing
                  ? "Purchase price (CAD)"
                  : "Cost per unit (CAD)"}
              </label>

              <input
                id="purchasePrice"
                name="purchasePrice"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                placeholder="0.00"
                value={formData.purchasePrice}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

          </div>

          {/* Notes */}
          <div className="equipment-form-field">
            <label htmlFor="notes">
              Notes (optional)
            </label>

            <textarea
              id="notes"
              name="notes"
              placeholder="Enter any additional information..."
              value={formData.notes}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
              disabled={submitting}
            />

            <span className="equipment-form-character-count">
              {formData.notes.length}/1000
            </span>
          </div>

          {/* Calculated inventory summary - add mode only */}
          {!isEditing && (
            <div
              className="equipment-form-stock-summary"
              aria-live="polite"
            >
              <div className="equipment-form-summary-row">
                <span>Total units</span>
                <strong>{quantity}</strong>
              </div>

              <div className="equipment-form-summary-row">
                <span>Available units</span>

                <strong className="equipment-form-available">
                  {availableQuantity}
                </strong>
              </div>

              <div className="equipment-form-summary-row">
                <span>Maintenance units</span>

                <strong className="equipment-form-maintenance">
                  {maintenanceQuantity}
                </strong>
              </div>
            </div>
          )}

          {/* Maintenance warning */}
          {requiresMaintenance && (
            <div className="equipment-form-warning">
              {isEditing
                ? "This unit will be placed in maintenance and cannot be rented until it is made available again."
                : "Units in poor or damaged condition will require maintenance before they can be rented."}
            </div>
          )}

          {/* Existing maintenance status warning */}
          {isEditing &&
            unit.status === "Maintenance" &&
            !requiresMaintenance && (
              <div className="equipment-form-warning">
                Updating the condition will not automatically
                make this unit available. Its status must be
                changed separately.
              </div>
            )}

          {/* Information message */}
          <div className="equipment-form-info">
            <Info size={18} />

            <span>
              {isEditing
                ? "Asset tags cannot be changed. Unit status is managed separately."
                : "Asset tags will be generated automatically for each unit."}
            </span>
          </div>

          {/* Error message */}
          {error && (
            <div
              className="equipment-form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Form footer */}
        <div className="equipment-form-footer">
          <button
            type="button"
            className="equipment-form-cancel"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="equipment-form-submit"
            disabled={submitting}
          >
            {submitting
              ? isEditing
                ? "Saving..."
                : "Adding..."
              : isEditing
                ? "Save changes"
                : "Add units"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default EquipmentUnitForm;