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
} from "../../services/equipmentApi";

import "./EquipmentUnitDetailsPage.css";

import EquipmentUnitForm from "../../components/equipmentUnits/EquipmentUnitForm";
import EquipmentUnitActions from "../../components/equipmentUnits/EquipmentUnitActions";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import EquipmentUnitRentalHistory from "../../components/equipmentUnits/EquipmentUnitRentalHistory";
import EquipmentUnitReservations from "../../components/equipmentUnits/EquipmentUnitReservations";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingState from "../../components/common/LoadingState";

import { formatDate } from "../../utils/formatDate";
import { formatCurrency } from "../../utils/formatCurrency";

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
    if (historyLoading) {
      return;
    }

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
      historyLoading ||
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
    const size = Number(nextPageSize);

    if (
      historyLoading ||
      size === historyPageSize ||
      ![10, 25, 50].includes(size)
    ) {
      return;
    }

    prepareHistoryRequest();

    setHistoryPageSize(size);
    setHistoryPage(1);
  }

  function handleUnitSaved() {
    setShowUnitForm(false);
    handleRefresh();
  }

  function handleSelectStatus(status) {
    if (
      !unit ||
      loading ||
      error ||
      updatingStatus ||
      pendingStatus ||
      unit.status === status ||
      !["Maintenance", "Available", "Retired"].includes(status)
    ) {
      return;
    }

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

  const statusActions = {
    Maintenance: {
      title: "Send unit to maintenance?",
      message:
        `Are you sure you want to send ${unit?.assetTag} ` +
        "to maintenance? This unit will not be available " +
        "for new reservations or equipment checkout." +
        (reservations.length > 0
          ? " Existing reservations will be preserved " +
          "but may require rescheduling, replacement " +
          "or cancellation."
          : ""),
      confirmLabel: "Send to maintenance",
      variant: "warning",
    },

    Available: {
      title: "Make unit available?",
      message:
        `Confirm that ${unit?.assetTag} is ready ` +
        "to be rented again. Rental availability " +
        "will still depend on equipment condition, " +
        "parent equipment status and existing reservations.",
      confirmLabel: "Make available",
      variant: "default",
    },

    Retired: {
      title: "Retire equipment unit?",
      message:
        `Are you sure you want to retire ${unit?.assetTag}? ` +
        "This action is permanent. The unit will no longer " +
        "be available for rentals, but its rental history " +
        "will be preserved.",
      confirmLabel: "Retire unit",
      variant: "danger",
    },
  };

  const isRefreshing = loading || historyLoading;
  const isInitialLoading = !hasLoaded && loading;

  return (
    <main className="management-page">

      {/* Back navigation */}
      <Link
        to={`/equipment/${id}`}
        className="back-link"
      >
        <ArrowLeft size={17} />
        Back to equipment details
      </Link>

      {/* Initial loading */}
      {isInitialLoading && (
        <LoadingState message="Loading unit details..." />
      )}

      {/* Page error */}
      <ErrorMessage
        message={error}
        onRetry={handleRefresh}
        loading={isRefreshing}
      />

      {!error && unit && (
        <>
          {/* Page header */}
          <header className="details-header">
            <div className="details-heading">
              <div className="details-icon">
                <Package size={30} />
              </div>

              <div>
                <h1>{unit.assetTag}</h1>

                <div className="details-meta">
                  <span>{unit.equipmentName}</span>
                </div>

                <span
                  className={`status-badge with-dot ${unit.status.toLowerCase()}`}
                >
                  {unit.status}
                </span>
              </div>
            </div>

            <div className="details-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={handleRefresh}
                disabled={isRefreshing || updatingStatus}
                aria-label="Refresh unit details"
                title="Refresh unit details"
              >
                <RefreshCw
                  size={18}
                  className={
                    isRefreshing
                      ? "is-spinning"
                      : ""
                  }
                />
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() => setShowUnitForm(true)}
                disabled={
                  loading ||
                  Boolean(error) ||
                  updatingStatus ||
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

              <div
                inert={
                  loading ||
                  Boolean(error) ||
                  updatingStatus
                }
              >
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
              className="warning-notice"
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

          {/* Unsuitable equipment condition warning */}

          {["Poor", "Damaged"].includes(unit.condition) &&
            unit.status !== "Retired" && (
              <div
                className="warning-notice"
                role="status"
              >
                <AlertTriangle
                  size={20}
                  aria-hidden="true"
                />

                <div>
                  <strong>
                    Equipment condition requires attention
                  </strong>

                  <p>
                    This unit is currently marked as{" "}
                    {unit.condition.toLowerCase()}.
                    It cannot be reserved or checked out
                    until its condition is suitable for rental.
                  </p>
                </div>
              </div>
            )}

          {/* Current and upcoming rentals */}
          <div
            className={`table-content ${loading || error ? "is-loading" : ""
              }`}
            aria-busy={loading}
            inert={loading || Boolean(error)}
          >
            <EquipmentUnitReservations
              reservations={reservations}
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
          />

          {/* Unit information */}
          <section
            className="information-panel"
            aria-busy={loading}
          >
            <div className="information-panel-header">
              <h2>Unit information</h2>

              <p>
                Information about this individual
                physical unit.
              </p>
            </div>

            <dl className="information-grid">

              <div className="information-field">
                <dt>Asset tag</dt>
                <dd>{unit.assetTag}</dd>
              </div>

              <div className="information-field">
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

              <div className="information-field">
                <dt>Condition</dt>
                <dd>
                  <span
                    className={`status-badge ${unit.condition.toLowerCase()}`}
                  >
                    {unit.condition}
                  </span>
                </dd>
              </div>

              <div className="information-field">
                <dt>Status</dt>
                <dd>
                  <span
                    className={`status-badge with-dot ${unit.status.toLowerCase()}`}
                  >
                    {unit.status}
                  </span>
                </dd>
              </div>

              <div className="information-field">
                <dt>Purchase date</dt>
                <dd>{formatDate(unit.purchaseDate)}</dd>
              </div>

              <div className="information-field">
                <dt>Purchase price</dt>
                <dd>{formatCurrency(unit.purchasePrice)}</dd>
              </div>

              <div className="information-field">
                <dt>Created on</dt>
                <dd>{formatDate(unit.createdAt)}</dd>
              </div>

              <div className="information-field">
                <dt>Last updated</dt>
                <dd>{formatDate(unit.updatedAt)}</dd>
              </div>

              <div className="information-field full-width">
                <dt>Notes</dt>

                <dd className="information-description">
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