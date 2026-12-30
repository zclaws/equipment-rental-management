import { useEffect, useRef, useState } from "react";

import {
  X,
  Plus,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import RentalEquipmentSelector from "../RentalEquipmentSelector";
import RentalDraftItems from "../RentalDraftItems";

import LoadingState from "../../common/LoadingState";
import ErrorMessage from "../../common/ErrorMessage";

import {
  getEquipment,
} from "../../../services/equipmentApi";

import {
  addRentalItems,
} from "../../../services/rentalApi";

import {
  getBusinessToday,
  calculateDraftTotal,
  isValidRentalDraft,
  isValidMoneyAmount,
  moneyToCents,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "../../../pages/rentals/CreateRentalPage.css";
import "./RentalDialogs.css";

export default function AddRentalItemsDialog({
  rental,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [equipment, setEquipment] = useState([]);
  const [draftItems, setDraftItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // =========================
  // Rental eligibility
  // =========================

  const isEligible =
    rental.status === "Active" &&
    rental.eligibility?.canAddItems === true;

  const today = getBusinessToday();

  const validDraftItems =
    isValidRentalDraft(draftItems, today);

  // =========================
  // Cost estimates
  // =========================

  const currentTotal =
    rental.financialSummary?.totalCost ??
    rental.totalCost ??
    null;

  const additionalCost =
    calculateDraftTotal(draftItems);

  const estimatedTotalCents =
    isValidMoneyAmount(currentTotal) &&
      isValidMoneyAmount(additionalCost)
      ? moneyToCents(currentTotal) +
      moneyToCents(additionalCost)
      : null;

  const estimatedTotal =
    estimatedTotalCents !== null &&
      Number.isSafeInteger(estimatedTotalCents)
      ? estimatedTotalCents / 100
      : null;

  const canSubmit =
    isEligible &&
    validDraftItems &&
    estimatedTotal !== null &&
    !loading &&
    !loadError &&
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
  // Load equipment
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadEquipment() {
      setLoading(true);
      setLoadError("");

      try {
        const data = await getEquipment();

        if (!cancelled) {
          setEquipment(data);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err.message || "Failed to load equipment."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadEquipment();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // =========================
  // Draft item management
  // =========================

  function handleAddItems(items) {
    setDraftItems((previous) => [
      ...previous,
      ...items,
    ]);

    setSubmitError("");
  }

  function handleRemoveItem(draftId) {
    setDraftItems((previous) =>
      previous.filter(
        (item) => item.draftId !== draftId
      )
    );

    setSubmitError("");
  }

  // =========================
  // Close dialog
  // =========================

  function handleClose() {
    if (submittingRef.current) {
      return;
    }

    if (
      draftItems.length > 0 &&
      !window.confirm(
        "Discard the new rental items?"
      )
    ) {
      return;
    }

    onClose();
  }

  // =========================
  // Submit new rental items
  // =========================

  async function handleSubmit() {
    if (!canSubmit || submittingRef.current) {
      return;
    }

    if (!isValidRentalDraft(draftItems, getBusinessToday())) {
      setSubmitError(
        "One or more rental items contain invalid reservation dates or pricing. Remove and re-add the affected items."
      );

      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setSubmitError("");

    const request = {
      rentalId: rental.id,

      items: draftItems.map((item) => ({
        equipmentUnitId: item.equipmentUnitId,
        startDate: item.startDate,
        dueDate: item.dueDate,
      })),
    };

    let result;

    try {
      result = await addRentalItems(request);
    } catch (err) {
      setSubmitError(
        err.message || "Failed to add rental items."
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
      className="dialog dialog-extra-wide rental-add-items-dialog"
      aria-labelledby="add-rental-items-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <div
        className="dialog-layout"
        aria-busy={submitting}
      >
        {/* Header */}

        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              RENTALS
            </span>

            <h2 id="add-rental-items-title">
              Add rental items
            </h2>

            <p>
              Select additional equipment to add to this rental.
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close add items dialog"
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
              <AlertTriangle size={20} aria-hidden="true" />

              <span>
                This rental is not currently eligible
                for additional equipment.
              </span>
            </div>
          )}

          {loading ? (
            <LoadingState message="Loading equipment..." />
          ) : loadError ? (
            <ErrorMessage
              message={loadError}
              onRetry={() =>
                setRefreshKey((previous) => previous + 1)
              }
            />
          ) : (
            <>
              {/* Reused equipment selector */}

              <RentalEquipmentSelector
                equipment={equipment}
                draftItems={draftItems}
                onAddItems={handleAddItems}
                disabled={submitting || !isEligible}
              />

              {/* Reused draft items table */}

              <RentalDraftItems
                items={draftItems}
                onRemoveItem={handleRemoveItem}
                disabled={submitting}
              />
            </>
          )}

          {/* Invalid draft warning */}

          {draftItems.length > 0 && !validDraftItems && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} aria-hidden="true" />

              <span>
                One or more rental items contain invalid
                reservation dates or pricing. Remove and
                re-add the affected items.
              </span>
            </div>
          )}

          {draftItems.length > 0 &&
            validDraftItems &&
            estimatedTotal === null && (
              <div className="rental-dialog-warning">
                <AlertTriangle size={18} aria-hidden="true" />

                <span>
                  Unable to calculate the updated rental cost.
                  Close and reopen this dialog before trying again.
                </span>
              </div>
            )}

          {/* Updated rental cost estimate */}

          <div className="rental-return-summary">
            <h3>Updated rental cost estimate</h3>

            <div className="rental-return-summary-row">
              <span>Current rental cost</span>

              <strong>
                {formatCurrency(currentTotal)}
              </strong>
            </div>

            <div className="rental-return-summary-row">
              <span>Additional rental cost</span>

              <strong className="rental-add-items-cost">
                {additionalCost !== null
                  ? `+${formatCurrency(additionalCost)}`
                  : "—"}
              </strong>
            </div>

            <div className="rental-return-summary-total">
              <span>Estimated updated total</span>

              <strong>
                {formatCurrency(estimatedTotal)}
              </strong>
            </div>

            <p>
              Existing payments will remain unchanged.
              The server will calculate the updated
              rental total and outstanding balance.
            </p>
          </div>

          {submitError && (
            <div
              className="form-error"
              role="alert"
            >
              {submitError}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="dialog-footer">
          <span className="rental-inspection-progress">
            {draftItems.length} new{" "}
            {draftItems.length === 1 ? "item" : "items"}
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
            type="button"
            className="primary-button"
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            {submitting ? (
              <LoaderCircle
                size={17}
                className="is-spinning"
                aria-hidden="true"
              />
            ) : (
              <Plus
                size={17}
                aria-hidden="true"
              />
            )}

            {submitting
              ? "Adding items..."
              : `Add ${draftItems.length} ${draftItems.length === 1
                ? "item"
                : "items"
              }`}
          </button>
        </div>
      </div>
    </dialog>
  );
}