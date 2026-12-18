import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Package,
  RefreshCw,
  CalendarCheck,
  AlertTriangle,
  Pencil
} from "lucide-react";

import {
  getEquipmentUnitById,
  getUnitReservations,
  getUnitRentalHistory,
  updateEquipmentUnitStatus
} from "../services/equipmentApi";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import "./EquipmentUnitDetailsPage.css";
import EquipmentUnitForm from "../components/equipment/EquipmentUnitForm";
import EquipmentUnitActions from "../components/equipment/EquipmentUnitActions";
import ConfirmationDialog from "../components/ConfirmationDialog";
import EquipmentUnitRentalHistory from "../components/equipment/EquipmentUnitRentalHistory";

function EquipmentUnitDetailsPage() {
  const { id, unitId } = useParams();

  const [unit, setUnit] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [rentalHistory, setRentalHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showUnitForm, setShowUnitForm] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchUnitDetails() {
      try {
        const [
          unitData,
          reservationData,
          historyData
        ] = await Promise.all([
          getEquipmentUnitById(unitId),
          getUnitReservations(unitId),
          getUnitRentalHistory(unitId)
        ]);

        if (Number(unitData.equipmentId) !== Number(id)) {
          throw new Error(
            "This unit does not belong to the selected equipment."
          );
        }

        if (!cancelled) {
          setUnit(unitData);
          setReservations(reservationData);
          setRentalHistory(historyData);
          setError("");
        }
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchUnitDetails();

    return () => {
      cancelled = true;
    };
  }, [id, unitId, refreshKey]);

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  function handleUnitSaved() {
    setShowUnitForm(false);
    handleRefresh();
  }

  function handleSelectStatus(status) {
    setStatusError("");
    setPendingStatus(status);
  }

  function handleCloseStatusDialog() {
    if (!updatingStatus) {
      setPendingStatus(null);
      setStatusError("");
    }
  }

  async function handleConfirmStatus() {
    if (!pendingStatus || updatingStatus) {
      return;
    }

    setUpdatingStatus(true);
    setStatusError("");

    try {
      await updateEquipmentUnitStatus(
        unit.id,
        pendingStatus
      );

      setPendingStatus(null);
      handleRefresh();
    } catch (error) {
      setStatusError(error.message);
    } finally {
      setUpdatingStatus(false);
    }
  }

  function formatPrice(price) {
    if (price === null || price === undefined) {
      return "—";
    }

    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD"
    }).format(price);
  }

  function formatDate(date) {
    if (!date) {
      return "—";
    }

    return new Date(date).toLocaleDateString("en-CA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      ...(date.length === 10
        ? { timeZone: "UTC" }
        : {})
    });
  }

  const statusActions = {
    Maintenance: {
      title: "Send unit to maintenance?",
      message:
        `Are you sure you want to send ${unit?.assetTag} ` +
        "to maintenance? This unit will not be available " +
        "for rentals." +
        (reservations.length > 0
          ? " Existing reservations will require attention."
          : ""),
      confirmLabel: "Send to maintenance",
      variant: "warning"
    },

    Available: {
      title: "Make unit available?",
      message:
        `Confirm that ${unit?.assetTag} is ready ` +
        "to be rented again.",
      confirmLabel: "Make available",
      variant: "default"
    },

    Retired: {
      title: "Retire equipment unit?",
      message:
        `Are you sure you want to retire ${unit?.assetTag}? ` +
        "This action is permanent. The unit will no longer " +
        "be available for rentals, but its rental history " +
        "will be preserved.",
      confirmLabel: "Retire unit",
      variant: "danger"
    }
  };

  return (
    <main className="equipment-details-page">

      {/* Back navigation */}
      <Link
        to={`/equipment/${id}`}
        className="equipment-back-link"
      >
        <ArrowLeft size={17} />
        Back to equipment details
      </Link>

      {/* Loading */}
      {loading && (
        <div className="equipment-message">
          Loading unit details...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <>
          <div
            className="equipment-error"
            role="alert"
          >
            {error}
          </div>

          <button
            type="button"
            className="equipment-secondary-button"
            onClick={handleRefresh}
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </>
      )}

      {!loading && !error && unit && (
        <>
          {/* Page header */}
          <header className="equipment-details-header">
            <div className="equipment-details-heading">
              <div className="equipment-details-icon">
                <Package size={30} />
              </div>

              <div>
                <h1>{unit.assetTag}</h1>

                <div className="equipment-details-meta">
                  <span>{unit.equipmentName}</span>
                </div>

                <span
                  className={`equipment-unit-status ${unit.status.toLowerCase()}`}
                >
                  <span className="equipment-status-dot" />
                  {unit.status}
                </span>
              </div>
            </div>

            <div className="equipment-details-actions">
              <button
                type="button"
                className="equipment-secondary-button"
                onClick={handleRefresh}
                aria-label="Refresh unit details"
                title="Refresh unit details"
              >
                <RefreshCw size={18} />
              </button>
              <button
                type="button"
                className="equipment-primary-button"
                onClick={() => setShowUnitForm(true)}
                disabled={
                  unit.status === "Rented" ||
                  unit.status === "Retired"
                }
                title={
                  unit.status === "Rented"
                    ? "Rented units cannot be edited"
                    : unit.status === "Retired"
                      ? "Retired units cannot be edited"
                      : "Edit unit"
                }
              >
                <Pencil size={17} />
                Edit unit
              </button>
              <EquipmentUnitActions
                unit={unit}
                reservations={reservations}
                onSelectAction={handleSelectStatus}
              />
            </div>
          </header>

          {/* Inactive equipment warning */}
          {unit.equipmentIsActive === false && (
            <div
              className="equipment-inactive-notice"
              role="status"
            >
              <AlertTriangle size={20} />

              <div>
                <strong>Parent equipment is inactive</strong>

                <p>
                  This unit cannot be rented while its parent
                  equipment is inactive. Reactivate the equipment
                  to restore rental availability for eligible units.
                </p>
              </div>
            </div>
          )}

          {/* Unit information */}
          <section className="equipment-information-panel">
            <div className="equipment-information-header">
              <h2>Unit information</h2>

              <p>
                Information about this individual
                physical unit.
              </p>
            </div>

            <dl className="equipment-information-grid">

              <div className="equipment-information-field">
                <dt>Asset tag</dt>
                <dd>{unit.assetTag}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Equipment</dt>
                <dd>
                  <Link
                    to={`/equipment/${id}`}
                    className="equipment-parent-link"
                  >
                    {unit.equipmentName}
                  </Link>
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Condition</dt>
                <dd>
                  <span
                    className={`equipment-condition-badge ${unit.condition.toLowerCase()}`}
                  >
                    {unit.condition}
                  </span>
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Status</dt>
                <dd>
                  <span
                    className={`equipment-unit-status ${unit.status.toLowerCase()}`}
                  >
                    <span className="equipment-status-dot" />
                    {unit.status}
                  </span>
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Purchase date</dt>
                <dd>{formatDate(unit.purchaseDate)}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Purchase price</dt>
                <dd>{formatPrice(unit.purchasePrice)}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Created on</dt>
                <dd>{formatDate(unit.createdAt)}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Last updated</dt>
                <dd>{formatDate(unit.updatedAt)}</dd>
              </div>

              <div className="equipment-information-field full-width">
                <dt>Notes</dt>

                <dd className="equipment-description">
                  {unit.notes || "No notes provided."}
                </dd>
              </div>

            </dl>
          </section>

          {/* Current and upcoming rentals */}
          <section className="equipment-inventory">
            <div className="equipment-inventory-header">
              <div>
                <h2>Current and upcoming rentals</h2>

                <p>
                  Outstanding reservations and rentals
                  for this unit.
                </p>
              </div>

              <span className="equipment-type-count">
                {reservations.length} records
              </span>
            </div>

            {reservations.length === 0 ? (
              <div className="equipment-empty">
                <CalendarCheck size={36} />

                <h3>No outstanding rentals</h3>

                <p>
                  This unit has no active rentals
                  or reservations.
                </p>
              </div>
            ) : (
              <div className="equipment-table-wrapper">
                <table className="equipment-table equipment-reservations-table">
                  <thead>
                    <tr>
                      <th>Rental ID</th>
                      <th>Customer</th>
                      <th>Start date</th>
                      <th>Due date</th>
                      <th>Status</th>
                      <th>Attention</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reservations.map((reservation) => (
                      <tr key={reservation.id}>
                        <td>
                          #{reservation.rentalId}
                        </td>

                        <td>
                          {reservation.customerName}
                        </td>

                        <td>
                          {formatDate(reservation.startDate)}
                        </td>

                        <td>
                          {formatDate(reservation.dueDate)}
                        </td>

                        <td>
                          <span
                            className={`equipment-reservation-status ${reservation.status.toLowerCase()}`}
                          >
                            {reservation.status}
                          </span>
                        </td>

                        <td>
                          {reservation.requiresAttention ? (
                            <span className="equipment-reservation-warning">
                              <AlertTriangle size={16} />
                              Requires attention
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="equipment-inventory-footer">
              Showing {reservations.length} outstanding records
            </div>
          </section>

          {/* Rental history */}
          <EquipmentUnitRentalHistory
            history={rentalHistory}
            formatDate={formatDate}
          />
        </>
      )}

      {showUnitForm && unit && (
        <EquipmentUnitForm
          unit={unit}
          onClose={() => setShowUnitForm(false)}
          onSuccess={handleUnitSaved}
        />
      )}

      {pendingStatus && unit && (
        <ConfirmationDialog
          {...statusActions[pendingStatus]}
          submitting={updatingStatus}
          error={statusError}
          onConfirm={handleConfirmStatus}
          onClose={handleCloseStatusDialog}
        />
      )}
    </main>
  );
}

export default EquipmentUnitDetailsPage;