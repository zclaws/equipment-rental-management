import { useEffect, useRef, useState } from "react";

import {
  X,
  Package,
  ArrowRight,
  ArrowLeftRight,
  RefreshCw,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import LoadingState from "../../common/LoadingState";
import ErrorMessage from "../../common/ErrorMessage";
import EmptyState from "../../common/EmptyState";

import {
  checkEquipmentAvailability,
} from "../../../services/equipmentApi";

import {
  replaceRentalItemUnit,
} from "../../../services/rentalApi";

import {
  canReplaceRentalItem,
  formatRentalDate,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

export default function ReplaceRentalItemDialog({
  rental,
  item,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [availableUnits, setAvailableUnits] =
    useState([]);

  const [selectedUnitId, setSelectedUnitId] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // =========================
  // Eligibility
  // =========================

  const isEligible =
    canReplaceRentalItem(item, rental);

  const selectedUnit = availableUnits.find(
    (unit) => unit.id === selectedUnitId
  );

  const canSubmit =
    isEligible &&
    Boolean(selectedUnit) &&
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
  // Load available units
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadAvailableUnits() {
      setLoading(true);
      setLoadError("");
      setSelectedUnitId(null);

      try {
        const data = await checkEquipmentAvailability(
          item.equipmentId,
          item.startDate,
          item.dueDate
        );

        const replacementUnits =
          (data.availableUnits ?? []).filter(
            (unit) =>
              unit.id !== item.equipmentUnitId
          );

        if (!cancelled) {
          setAvailableUnits(replacementUnits);
        }
      } catch (err) {
        if (!cancelled) {
          setAvailableUnits([]);

          setLoadError(
            err.message ||
              "Failed to load replacement units."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAvailableUnits();

    return () => {
      cancelled = true;
    };
  }, [
    item.equipmentId,
    item.equipmentUnitId,
    item.startDate,
    item.dueDate,
    refreshKey,
  ]);

  // =========================
  // Selection and refresh
  // =========================

  function handleSelectUnit(unitId) {
    setSelectedUnitId(unitId);
    setSubmitError("");
  }

  function handleRefresh() {
    setSelectedUnitId(null);
    setSubmitError("");

    setRefreshKey(
      (previous) => previous + 1
    );
  }

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  // =========================
  // Submit replacement
  // =========================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setSubmitError("");

    const request = {
      equipmentUnitId: selectedUnit.id,
    };

    let result;

    try {
      result = await replaceRentalItemUnit(
        item.id,
        request
      );
    } catch (err) {
      setSubmitError(
        err.message ||
          "Failed to replace equipment unit."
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
      aria-labelledby="replace-rental-item-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* Header */}

        <div className="rental-dialog-header">
          <div>
            <h2 id="replace-rental-item-title">
              Replace equipment unit
            </h2>

            <p>{rental.rentalReference}</p>
          </div>

          <button
            type="button"
            className="rental-dialog-close"
            aria-label="Close replacement dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}

        <div className="rental-dialog-body">
          <p className="rental-dialog-description">
            Select another available physical unit
            of the same equipment type. Reservation
            dates and the original rental price will
            remain unchanged.
          </p>

          {/* Current equipment */}

          <div className="rental-dialog-equipment">
            <div className="rental-dialog-equipment-icon">
              <Package size={24} />
            </div>

            <div className="rental-dialog-equipment-info">
              <strong>{item.equipmentName}</strong>

              <span className="rental-asset-link">
                Current unit: {item.assetTag}
              </span>
            </div>

            <span
              className={`status-badge ${
                item.equipmentUnitStatus?.toLowerCase()
                ?? "none"
              }`}
            >
              {item.equipmentUnitStatus ?? "Unknown"}
            </span>
          </div>

          {!isEligible && (
            <div className="rental-dialog-warning">
              <AlertTriangle size={18} />

              <span>
                This rental item is not currently
                eligible for equipment replacement.
              </span>
            </div>
          )}

          {/* Reservation information */}

          <div className="rental-inspection-information">
            <div>
              <span>Start date</span>

              <strong>
                {formatRentalDate(item.startDate)}
              </strong>
            </div>

            <div>
              <span>Due date</span>

              <strong>
                {formatRentalDate(item.dueDate)}
              </strong>
            </div>

            <div>
              <span>Original daily rate</span>

              <strong>
                {formatCurrency(item.dailyPrice)}
              </strong>
            </div>

            <div>
              <span>Current item cost</span>

              <strong>
                {formatCurrency(item.cost?.totalCost)}
              </strong>
            </div>
          </div>

          {/* Replacement units */}

          <div className="rental-replacement-section">
            <div className="rental-replacement-heading">
              <div>
                <h3>Available replacement units</h3>

                {!loading && !loadError && (
                  <p>
                    {availableUnits.length} available{" "}
                    {availableUnits.length === 1
                      ? "unit"
                      : "units"}
                  </p>
                )}
              </div>

              <button
                type="button"
                className="secondary-button"
                disabled={loading || submitting}
                onClick={handleRefresh}
              >
                <RefreshCw
                  size={16}
                  className={
                    loading ? "is-spinning" : ""
                  }
                />

                Refresh
              </button>
            </div>

            {loading ? (
              <LoadingState
                message="Checking equipment availability..."
              />
            ) : loadError ? (
              <ErrorMessage
                message={loadError}
                onRetry={handleRefresh}
              />
            ) : availableUnits.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No replacement units available"
                description="There are no other available units of this equipment type for the current reservation period."
              />
            ) : (
              <div
                className="rental-replacement-list"
                role="group"
                aria-label="Replacement equipment units"
              >
                {availableUnits.map((unit) => (
                  <label
                    key={unit.id}
                    className={`rental-replacement-option ${
                      selectedUnitId === unit.id
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="replacement-unit"
                      value={unit.id}
                      checked={
                        selectedUnitId === unit.id
                      }
                      disabled={
                        submitting || !isEligible
                      }
                      onChange={() =>
                        handleSelectUnit(unit.id)
                      }
                    />

                    <div className="rental-replacement-unit">
                      <strong>{unit.assetTag}</strong>

                      <span>
                        Available for reservation period
                      </span>
                    </div>

                    <div className="rental-replacement-badges">
                      <span
                        className={`status-badge ${
                          unit.condition.toLowerCase()
                        }`}
                      >
                        {unit.condition}
                      </span>

                      <span
                        className={`status-badge ${
                          unit.status.toLowerCase()
                        }`}
                      >
                        {unit.status}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Replacement preview */}

          {selectedUnit && (
            <div className="rental-replacement-preview">
              <h3>Equipment replacement</h3>

              <div className="rental-replacement-comparison">
                <div>
                  <span>Current unit</span>
                  <strong>{item.assetTag}</strong>
                </div>

                <ArrowRight size={22} />

                <div>
                  <span>Replacement unit</span>

                  <strong>
                    {selectedUnit.assetTag}
                  </strong>
                </div>
              </div>
            </div>
          )}

          <p className="rental-dialog-description">
            The replacement unit must remain available
            when the operation is submitted. Existing
            payments and rental costs will not change.
          </p>

          {submitError && (
            <div
              className="rental-dialog-error"
              role="alert"
            >
              {submitError}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="rental-dialog-footer">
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
              <ArrowLeftRight size={17} />
            )}

            {submitting
              ? "Replacing..."
              : "Replace Unit"}
          </button>
        </div>
      </form>
    </dialog>
  );
}