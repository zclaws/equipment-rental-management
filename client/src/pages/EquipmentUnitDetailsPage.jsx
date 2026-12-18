import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Package,
  RefreshCw,
  AlertTriangle,
  Pencil
} from "lucide-react";

import {
  getEquipmentUnitById,
  getUnitReservations,
  getPagedUnitRentalHistory,
  updateEquipmentUnitStatus
} from "../services/equipmentApi";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import "./EquipmentUnitDetailsPage.css";
import EquipmentUnitForm from "../components/equipment/EquipmentUnitForm";
import EquipmentUnitActions from "../components/equipment/EquipmentUnitActions";
import ConfirmationDialog from "../components/ConfirmationDialog";
import EquipmentUnitRentalHistory from "../components/equipment/EquipmentUnitRentalHistory";
import EquipmentUnitReservations from "../components/equipment/EquipmentUnitReservations";

function EquipmentUnitDetailsPage() {
  const { id, unitId } = useParams();

  return (
    <EquipmentUnitDetailsContent
      key={`${id}-${unitId}`}
      id={id}
      unitId={unitId}
    />
  );
}

function EquipmentUnitDetailsContent({ id, unitId }) {
  // Unit details and outstanding reservations
  const [unit, setUnit] = useState(null);
  const [reservations, setReservations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Rental history
  const [rentalHistory, setRentalHistory] = useState([]);

  const [historySortBy, setHistorySortBy] =
    useState("historyDate");

  const [historySortDescending, setHistorySortDescending] =
    useState(true);

  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0
  });

  const [historyLoading, setHistoryLoading] = useState(true);
  const [hasHistoryLoaded, setHasHistoryLoaded] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // Forms and status actions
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
          reservationData
        ] = await Promise.all([
          getEquipmentUnitById(unitId),
          getUnitReservations(unitId)
        ]);

        if (Number(unitData.equipmentId) !== Number(id)) {
          throw new Error(
            "This unit does not belong to the selected equipment."
          );
        }

        if (!cancelled) {
          setUnit(unitData);
          setReservations(reservationData);
          setHasLoaded(true);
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

  useEffect(() => {
    let cancelled = false;

    async function fetchRentalHistory() {
      try {
        const data = await getPagedUnitRentalHistory(
          unitId,
          {
            page: historyPage,
            pageSize: historyPageSize,
            sortBy: historySortBy,
            sortDescending: historySortDescending
          }
        );

        if (!cancelled) {
          setRentalHistory(data.items);

          setHistoryPagination({
            page: data.page,
            pageSize: data.pageSize,
            totalCount: data.totalCount,
            totalPages: data.totalPages
          });

          setHasHistoryLoaded(true);
          setHistoryError("");

          if (data.page !== historyPage) {
            setHistoryPage(data.page);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setHistoryError(error.message);
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    }

    fetchRentalHistory();

    return () => {
      cancelled = true;
    };
  }, [
    unitId,
    historyPage,
    historyPageSize,
    historySortBy,
    historySortDescending,
    refreshKey,
    historyRefreshKey
  ]);

  function prepareHistoryRequest() {
    setHistoryLoading(true);
    setHistoryError("");
  }

  function handleRefresh() {
    setLoading(true);
    setError("");

    prepareHistoryRequest();

    setRefreshKey((previous) => previous + 1);
  }

  function handleHistoryRetry() {
    prepareHistoryRequest();

    setHistoryRefreshKey((previous) => previous + 1);
  }

  function handleHistorySort(field) {
    prepareHistoryRequest();

    if (historySortBy === field) {
      setHistorySortDescending(
        (previous) => !previous
      );
    } else {
      setHistorySortBy(field);

      setHistorySortDescending(
        field === "rentalId" ||
        field === "startDate" ||
        field === "checkoutDate"
      );
    }

    setHistoryPage(1);
  }

  function handleHistoryPageChange(nextPage) {
    if (
      nextPage === historyPage ||
      nextPage < 1 ||
      nextPage > historyPagination.totalPages
    ) {
      return;
    }

    prepareHistoryRequest();
    setHistoryPage(nextPage);
  }

  function handleHistoryPageSizeChange(nextPageSize) {
    if (nextPageSize === historyPageSize) {
      return;
    }

    prepareHistoryRequest();

    setHistoryPageSize(nextPageSize);
    setHistoryPage(1);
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

  const isRefreshing = loading || historyLoading;
  const isInitialLoading = !hasLoaded && loading;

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
      {isInitialLoading && (
        <div className="equipment-message">
          Loading unit details...
        </div>
      )}

      {/* Error */}
      {error && (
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
            disabled={isRefreshing}
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </>
      )}

      {!error && unit && (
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
                disabled={isRefreshing}
                aria-label="Refresh unit details"
                title="Refresh unit details"
              >
                <RefreshCw
                  size={18}
                  className={
                    isRefreshing
                      ? "equipment-refresh-spinning"
                      : ""
                  }
                />
              </button>

              <button
                type="button"
                className="equipment-primary-button"
                onClick={() => setShowUnitForm(true)}
                disabled={
                  loading ||
                  Boolean(error) ||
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

              <div inert={loading || Boolean(error)}>
                <EquipmentUnitActions
                  unit={unit}
                  reservations={reservations}
                  onSelectAction={handleSelectStatus}
                />
              </div>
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

          {/* Current and upcoming rentals */}
          <div
            className={`equipment-table-content ${loading || error ? "is-loading" : ""
              }`}
            aria-busy={loading}
            inert={loading || Boolean(error)}
          >
            <EquipmentUnitReservations
              reservations={reservations}
              formatDate={formatDate}
            />
          </div>

          {/* Rental history */}
          <EquipmentUnitRentalHistory
            history={rentalHistory}
            pagination={historyPagination}
            sortBy={historySortBy}
            sortDescending={historySortDescending}
            onSort={handleHistorySort}
            onPageChange={handleHistoryPageChange}
            onPageSizeChange={handleHistoryPageSizeChange}
            loading={historyLoading}
            hasLoaded={hasHistoryLoaded}
            error={historyError}
            onRetry={handleHistoryRetry}
            formatDate={formatDate}
          />
          
          {/* Unit information */}
          <section
            className="equipment-information-panel"
            aria-busy={loading}
          >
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