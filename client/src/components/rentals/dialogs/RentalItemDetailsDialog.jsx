import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X, Package, CalendarPlus } from "lucide-react";

import LoadingState from "../../common/LoadingState";
import ErrorMessage from "../../common/ErrorMessage";

import {
  getRentalItemExtensions,
} from "../../../services/rentalApi";

import {
  formatRentalDate,
  formatRentalTimestamp,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

import "./RentalDialogs.css";

function DetailField({ label, value }) {
  return (
    <div className="rental-dialog-detail-field">
      <span>{label}</span>

      <strong>{value ?? "—"}</strong>
    </div>
  );
}

function DetailSection({ title, children }) {
  return (
    <section className="rental-dialog-detail-section">
      <h3>{title}</h3>

      <div className="rental-dialog-detail-grid">
        {children}
      </div>
    </section>
  );
}

function DetailNotes({ label, value }) {
  return (
    <div className="rental-dialog-detail-notes">
      <span>{label}</span>

      <p>{value || "—"}</p>
    </div>
  );
}

function ExtensionRecord({ extension }) {
  const additionalDays = Math.round(
    (
      Date.parse(extension.newDueDate) -
      Date.parse(extension.previousDueDate)
    ) / 86400000
  );

  const wasOverdue =
    extension.overdueDaysBeforeExtension > 0;

  return (
    <div className="rental-extension-record">
      <div className="rental-extension-header">
        <div className="rental-extension-icon">
          <CalendarPlus size={20} />
        </div>

        <div className="rental-extension-identity">
          <strong>
            Extended by {additionalDays}{" "}
            {additionalDays === 1 ? "day" : "days"}
          </strong>

          <span>
            {formatRentalTimestamp(extension.extendedAt)}
          </span>
        </div>

        <span
          className={`status-badge with-dot ${wasOverdue ? "overdue" : "completed"
            }`}
        >
          {wasOverdue ? "Overdue extension" : "Standard extension"}
        </span>
      </div>

      <div className="rental-extension-dates">
        <DetailField
          label="Previous due date"
          value={formatRentalDate(
            extension.previousDueDate
          )}
        />

        <span
          className="rental-extension-arrow"
          aria-hidden="true"
        >
          →
        </span>

        <DetailField
          label="New due date"
          value={formatRentalDate(
            extension.newDueDate
          )}
        />
      </div>

      <div className="rental-dialog-detail-grid">
        <DetailField
          label="Extension date"
          value={formatRentalDate(
            extension.extensionDate
          )}
        />

        <DetailField
          label="Overdue days before extension"
          value={extension.overdueDaysBeforeExtension}
        />

        <DetailField
          label="Late surcharge"
          value={formatCurrency(
            extension.lateSurcharge
          )}
        />
      </div>

      {extension.reason && (
        <DetailNotes
          label="Extension reason"
          value={extension.reason}
        />
      )}
    </div>
  );
}

export default function RentalItemDetailsDialog({
  item,
  onClose,
}) {
  const dialogRef = useRef(null);

  const [extensions, setExtensions] = useState([]);
  const [loadingExtensions, setLoadingExtensions] =
    useState(item.extensionCount > 0);

  const [extensionError, setExtensionError] =
    useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const cost = item.cost;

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
  // Load extension history
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadExtensions() {
      if (!item.extensionCount) {
        setExtensions([]);
        setLoadingExtensions(false);
        return;
      }

      setLoadingExtensions(true);
      setExtensionError("");

      try {
        const data = await getRentalItemExtensions(
          item.id
        );

        if (cancelled) return;

        setExtensions(data);
      } catch (err) {
        if (cancelled) return;

        setExtensionError(
          err.message ||
          "Failed to load extension history."
        );
      } finally {
        if (!cancelled) {
          setLoadingExtensions(false);
        }
      }
    }

    loadExtensions();

    return () => {
      cancelled = true;
    };
  }, [
    item.id,
    item.extensionCount,
    refreshKey,
  ]);

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog-wide"
      aria-labelledby="rental-item-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-layout">
        {/* Header */}

        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              RENTALS
            </span>

            <h2 id="rental-item-details-title">
              Rental item details
            </h2>

            <p>
              View rental information, inspection records,
              costs and extension history.
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-body">
          {/* Equipment identity */}

          <div className="rental-dialog-equipment">
            <div className="rental-dialog-equipment-icon">
              <Package size={26} />
            </div>

            <div className="rental-dialog-equipment-info">
              <Link
                to={`/equipment/${item.equipmentId}`}
                className="rental-equipment-link"
              >
                {item.equipmentName}
              </Link>

              <Link
                to={`/equipment/${item.equipmentId}/units/${item.equipmentUnitId}`}
                className="rental-asset-link"
              >
                {item.assetTag}
              </Link>
            </div>

            <span
              className={`status-badge with-dot ${item.displayStatus.toLowerCase()}`}
            >
              {item.displayStatus}
            </span>
          </div>

          {/* Rental dates */}

          <DetailSection title="Rental period">
            <DetailField
              label="Start date"
              value={formatRentalDate(item.startDate)}
            />

            <DetailField
              label="Due date"
              value={formatRentalDate(item.dueDate)}
            />

            <DetailField
              label="Scheduled duration"
              value={`${cost?.scheduledDays ?? 0} ${cost?.scheduledDays === 1 ? "day" : "days"
                }`}
            />

            <DetailField
              label="Extensions"
              value={item.extensionCount ?? 0}
            />

            <DetailField
              label="Checkout date"
              value={formatRentalDate(item.checkoutDate)}
            />

            <DetailField
              label="Return date"
              value={formatRentalDate(item.returnDate)}
            />
          </DetailSection>

          {/* Current equipment information */}

          <DetailSection title="Current equipment information">
            <DetailField
              label="Physical status"
              value={item.equipmentUnitStatus}
            />

            <DetailField
              label="Current condition"
              value={item.equipmentUnitCondition}
            />

            <DetailField
              label="Equipment availability"
              value={
                item.isEquipmentActive
                  ? "Active"
                  : "Inactive"
              }
            />
          </DetailSection>

          {/* Checkout inspection */}

          {item.checkoutDate && (
            <DetailSection title="Checkout inspection">
              <DetailField
                label="Checkout condition"
                value={item.checkoutCondition}
              />

              <DetailNotes
                label="Checkout notes"
                value={item.checkoutNotes}
              />
            </DetailSection>
          )}

          {/* Return inspection */}

          {item.returnDate && (
            <DetailSection title="Return inspection">
              <DetailField
                label="Return condition"
                value={item.returnCondition}
              />

              <DetailField
                label="Maintenance required on return"
                value={
                  item.maintenanceRequiredOnReturn
                    ? "Yes"
                    : "No"
                }
              />

              <DetailNotes
                label="Return notes"
                value={item.returnNotes}
              />
            </DetailSection>
          )}

          {/* Cancellation */}

          {item.status === "Cancelled" && (
            <DetailSection title="Cancellation information">
              <DetailField
                label="Cancelled at"
                value={formatRentalTimestamp(
                  item.cancelledAt
                )}
              />

              <DetailField
                label="Cancellation reason"
                value={item.cancellationReason
                  ?.replace(/([a-z])([A-Z])/g, "$1 $2")}
              />

              <DetailNotes
                label="Cancellation notes"
                value={item.cancellationNotes}
              />
            </DetailSection>
          )}

          {/* Item costs */}

          <DetailSection
            title={
              cost?.isFinalized
                ? "Finalized cost breakdown"
                : "Estimated cost breakdown"
            }
          >
            <DetailField
              label="Daily rate"
              value={formatCurrency(item.dailyPrice)}
            />

            <DetailField
              label="Late fee multiplier"
              value={`${item.lateFeeMultiplier}×`}
            />

            <DetailField
              label="Base cost"
              value={formatCurrency(cost?.baseCost)}
            />

            <DetailField
              label="Current overdue days"
              value={cost?.currentOverdueDays ?? 0}
            />

            <DetailField
              label="Historical overdue days"
              value={cost?.historicalOverdueDays ?? 0}
            />

            <DetailField
              label="Extension late surcharge"
              value={formatCurrency(
                cost?.extensionLateSurcharge
              )}
            />

            <DetailField
              label="Current late fee"
              value={formatCurrency(
                cost?.currentLateFee
              )}
            />

            <DetailField
              label="Total late fees"
              value={formatCurrency(
                cost?.totalLateFee
              )}
            />

            <DetailField
              label="Damage fee"
              value={formatCurrency(cost?.damageFee)}
            />

            <DetailField
              label="Total cost"
              value={formatCurrency(cost?.totalCost)}
            />

            {item.damageFee > 0 && (
              <DetailNotes
                label="Damage fee reason"
                value={item.damageFeeReason}
              />
            )}
          </DetailSection>

          {/* Extension history */}

          <section className="rental-dialog-detail-section">
            <h3>
              Extension history ({item.extensionCount ?? 0})
            </h3>

            {loadingExtensions ? (
              <LoadingState
                message="Loading extension history..."
              />
            ) : extensionError ? (
              <ErrorMessage
                message={extensionError}
                onRetry={() =>
                  setRefreshKey((previous) => previous + 1)
                }
              />
            ) : extensions.length === 0 ? (
              <div className="rental-extension-empty">
                <CalendarPlus size={20} />

                <span>
                  {item.extensionCount > 0
                    ? "Extension records are unavailable."
                    : "No extensions recorded."}
                </span>
              </div>
            ) : (
              <div className="rental-extension-list">
                {extensions.map((extension) => (
                  <ExtensionRecord
                    key={extension.id}
                    extension={extension}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}