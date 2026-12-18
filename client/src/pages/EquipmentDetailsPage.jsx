import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate
} from "react-router-dom";

import {
  ArrowLeft,
  Package,
  CheckCircle,
  ShoppingBag,
  Wrench,
  RefreshCw,
  Pencil,
  Plus
} from "lucide-react";

import {
  getEquipmentById,
  getPagedEquipmentUnits,
  getCategories,
  updateEquipmentStatus,
  deleteEquipment
} from "../services/equipmentApi";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";

import EquipmentUnitFilters from "../components/equipment/EquipmentUnitFilters";
import EquipmentUnitTable from "../components/equipment/EquipmentUnitTable";
import EquipmentForm from "../components/equipment/EquipmentForm";
import EquipmentUnitForm from "../components/equipment/EquipmentUnitForm";
import EquipmentActions from "../components/equipment/EquipmentActions";
import ConfirmationDialog from "../components/ConfirmationDialog";
import EquipmentAvailability from "../components/equipment/EquipmentAvailability";
import Pagination from "../components/Pagination";
import useDebounce from "../hooks/useDebounce";

function EquipmentDetailsPage() {
  const { id } = useParams();

  return (
    <EquipmentDetailsContent
      key={id}
      id={id}
    />
  );
}

function EquipmentDetailsContent({ id }) {
  const navigate = useNavigate();

  // Equipment information
  const [equipment, setEquipment] = useState(null);
  const [categories, setCategories] = useState([]);

  // Equipment units
  const [units, setUnits] = useState([]);

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");

  const debouncedSearch = useDebounce(search);

  // Sorting
  const [sortBy, setSortBy] = useState("assetTag");
  const [sortDescending, setSortDescending] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0
  });

  // Loading and errors
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasTableLoaded, setHasTableLoaded] = useState(false);

  const [error, setError] = useState("");
  const [tableError, setTableError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Forms
  const [showEquipmentForm, setShowEquipmentForm] = useState(false);
  const [showUnitForm, setShowUnitForm] = useState(false);

  // Equipment actions
  const [pendingAction, setPendingAction] = useState(null);
  const [processingAction, setProcessingAction] = useState(false);
  const [actionError, setActionError] = useState("");

  // Fetch equipment information
  useEffect(() => {
    let cancelled = false;

    async function fetchEquipmentDetails() {
      try {
        const [
          equipmentData,
          categoriesData
        ] = await Promise.all([
          getEquipmentById(id),
          getCategories()
        ]);

        if (!cancelled) {
          setEquipment(equipmentData);
          setCategories(categoriesData);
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

    fetchEquipmentDetails();

    return () => {
      cancelled = true;
    };
  }, [id, refreshKey]);

  // Fetch paginated equipment units
  useEffect(() => {
    let cancelled = false;

    if (search !== debouncedSearch) {
      return;
    }

    async function fetchEquipmentUnits() {
      try {
        const data = await getPagedEquipmentUnits(id, {
          page,
          pageSize,
          search: debouncedSearch,
          status: statusFilter,
          condition: conditionFilter,
          sortBy,
          sortDescending
        });

        if (!cancelled) {
          setUnits(data.items);

          setPagination({
            page: data.page,
            pageSize: data.pageSize,
            totalCount: data.totalCount,
            totalPages: data.totalPages
          });

          setHasTableLoaded(true);
          setTableError("");

          if (data.page !== page) {
            setPage(data.page);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setTableError(error.message);
        }
      } finally {
        if (!cancelled) {
          setTableLoading(false);
        }
      }
    }

    fetchEquipmentUnits();

    return () => {
      cancelled = true;
    };
  }, [
    id,
    page,
    pageSize,
    search,
    debouncedSearch,
    statusFilter,
    conditionFilter,
    sortBy,
    sortDescending,
    refreshKey
  ]);

  // Loading helpers
  function prepareTableRequest() {
    setTableLoading(true);
    setTableError("");
  }

  function handleRefresh() {
    setLoading(true);
    setError("");

    prepareTableRequest();

    setRefreshKey((previous) => previous + 1);
  }

  // Form handlers
  function handleEquipmentSaved() {
    setShowEquipmentForm(false);
    handleRefresh();
  }

  function handleEquipmentFormClose() {
    setShowEquipmentForm(false);
    handleRefresh();
  }

  function handleUnitsAdded() {
    setShowUnitForm(false);
    resetFilters();
    handleRefresh();
  }

  // Search and filter handlers
  function handleSearchChange(value) {
    if (value === search) {
      return;
    }

    prepareTableRequest();

    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value) {
    if (value === statusFilter) {
      return;
    }

    prepareTableRequest();

    setStatusFilter(value);
    setPage(1);
  }

  function handleConditionChange(value) {
    if (value === conditionFilter) {
      return;
    }

    prepareTableRequest();

    setConditionFilter(value);
    setPage(1);
  }

  function resetFilters() {
    if (
      search === "" &&
      statusFilter === "all" &&
      conditionFilter === "all" &&
      page === 1
    ) {
      return;
    }

    prepareTableRequest();

    setSearch("");
    setStatusFilter("all");
    setConditionFilter("all");
    setPage(1);
  }

  // Sorting handler
  function handleSort(field) {
    prepareTableRequest();

    if (sortBy === field) {
      setSortDescending((previous) => !previous);
    } else {
      setSortBy(field);

      // Purchase date defaults to newest first
      setSortDescending(field === "purchaseDate");
    }

    setPage(1);
  }

  // Pagination handlers
  function handlePageChange(newPage) {
    if (
      newPage === page ||
      newPage < 1 ||
      newPage > pagination.totalPages
    ) {
      return;
    }

    prepareTableRequest();
    setPage(newPage);
  }

  function handlePageSizeChange(newPageSize) {
    if (newPageSize === pageSize) {
      return;
    }

    prepareTableRequest();

    setPageSize(newPageSize);
    setPage(1);
  }

  // Formatting helpers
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
      ...(date.length === 10 ? { timeZone: "UTC" } : {})
    });
  }

  // All associated units, including retired units
  const totalAssociatedUnits = equipment
    ? equipment.totalQuantity + equipment.retiredQuantity
    : 0;

  // Inventory statistics
  const statistics = equipment
    ? [
      {
        label: "Total units",
        value: equipment.totalQuantity,
        icon: Package,
        type: "total"
      },
      {
        label: "Available",
        value: equipment.availableQuantity,
        icon: CheckCircle,
        type: "available"
      },
      {
        label: "Rented",
        value: equipment.rentedQuantity,
        icon: ShoppingBag,
        type: "rented"
      },
      {
        label: "Maintenance",
        value: equipment.maintenanceQuantity,
        icon: Wrench,
        type: "maintenance"
      }
    ]
    : [];

  // Equipment lifecycle actions
  function handleSelectAction(action) {
    setActionError("");

    if (
      action === "delete" &&
      totalAssociatedUnits > 0
    ) {
      setPendingAction("deleteBlocked");
      return;
    }

    setPendingAction(action);
  }

  function handleCloseActionDialog() {
    if (!processingAction) {
      setPendingAction(null);
      setActionError("");
    }
  }

  async function handleConfirmAction() {
    if (!pendingAction || processingAction) {
      return;
    }

    setProcessingAction(true);
    setActionError("");

    try {
      if (pendingAction === "delete") {
        await deleteEquipment(equipment.id);

        setPendingAction(null);
        navigate("/equipment");
        return;
      }

      if (
        pendingAction === "deactivate" ||
        pendingAction === "reactivate"
      ) {
        await updateEquipmentStatus(
          equipment.id,
          pendingAction === "reactivate"
        );
      }

      setPendingAction(null);
      handleRefresh();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setProcessingAction(false);
    }
  }

  const equipmentActions = {
    deactivate: {
      title: "Deactivate equipment?",
      message:
        `Are you sure you want to deactivate ${equipment?.name}? ` +
        "It will no longer be available for new rentals. " +
        "All physical units and rental history will be preserved.",
      confirmLabel: "Deactivate equipment",
      variant: "warning"
    },

    reactivate: {
      title: "Reactivate equipment?",
      message:
        `Are you sure you want to reactivate ${equipment?.name}? ` +
        "Its available physical units can be rented again.",
      confirmLabel: "Reactivate equipment",
      variant: "default"
    },

    delete: {
      title: "Delete equipment?",
      message:
        `Are you sure you want to permanently delete ${equipment?.name}? ` +
        "This action cannot be undone.",
      confirmLabel: "Delete equipment",
      variant: "danger"
    },

    deleteBlocked: {
      title: "Equipment cannot be deleted",
      message:
        `${equipment?.name} has ${totalAssociatedUnits} associated ` +
        "physical unit(s). Equipment with associated units " +
        "cannot be deleted. " +
        (
          equipment?.isActive
            ? "You can deactivate it instead to preserve its inventory and rental history."
            : "This equipment is already inactive, and its inventory records are preserved."
        ),
      confirmLabel: equipment?.isActive
        ? "Deactivate instead"
        : "OK",
      variant: "warning"
    }
  };

  const isRefreshing = loading || tableLoading;

  const isInitialLoading =
    !hasLoaded && loading;

  const isInitialTableLoading =
    !hasTableLoaded && tableLoading;

  return (
    <main className="equipment-details-page">

      {/* Back navigation */}
      <Link
        to="/equipment"
        className="equipment-back-link"
      >
        <ArrowLeft size={17} />
        Back to equipment
      </Link>

      {/* Initial loading */}
      {isInitialLoading && (
        <div className="equipment-message">
          Loading equipment details...
        </div>
      )}

      {/* Equipment information error */}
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

      {hasLoaded && equipment && (
        <>
          {/* Page header */}
          <header className="equipment-details-header">
            <div className="equipment-details-heading">
              <div className="equipment-details-icon">
                <Package size={30} />
              </div>

              <div>
                <h1>{equipment.name}</h1>

                <div className="equipment-details-meta">
                  <span>{equipment.equipmentCode}</span>

                  <span className="equipment-meta-dot" />

                  <span>{equipment.categoryName}</span>
                </div>

                <span
                  className={`equipment-status ${equipment.isActive
                      ? "active"
                      : "inactive"
                    }`}
                >
                  <span className="equipment-status-dot" />

                  {equipment.isActive
                    ? "Active"
                    : "Inactive"}
                </span>
              </div>
            </div>

            <div className="equipment-details-actions">
              <button
                type="button"
                className="equipment-secondary-button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                aria-label="Refresh equipment details"
                title="Refresh equipment details"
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
                onClick={() => setShowEquipmentForm(true)}
                disabled={loading || Boolean(error)}
              >
                <Pencil size={17} />
                Edit equipment
              </button>

              <div inert={loading || Boolean(error)}>
                <EquipmentActions
                  equipment={equipment}
                  onSelectAction={handleSelectAction}
                />
              </div>
            </div>
          </header>

          {/* Inventory statistics */}
          <section
            className="equipment-statistics"
            aria-label="Inventory statistics"
            aria-busy={loading}
          >
            {statistics.map((statistic) => {
              const Icon = statistic.icon;

              return (
                <div
                  key={statistic.label}
                  className="equipment-stat-card"
                >
                  <div className="equipment-stat-header">
                    <span>{statistic.label}</span>

                    <div
                      className={`equipment-stat-icon ${statistic.type}`}
                    >
                      <Icon size={20} />
                    </div>
                  </div>

                  <strong className="equipment-stat-number">
                    {statistic.value}
                  </strong>
                </div>
              );
            })}
          </section>

          {/* Equipment information */}
          <section className="equipment-information-panel">
            <div className="equipment-information-header">
              <h2>Equipment information</h2>

              <p>
                General information about this equipment.
              </p>
            </div>

            <dl className="equipment-information-grid">
              <div className="equipment-information-field">
                <dt>Equipment code</dt>
                <dd>{equipment.equipmentCode}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Category</dt>
                <dd>{equipment.categoryName}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Daily rental rate</dt>

                <dd>
                  {formatPrice(equipment.dailyPrice)}

                  <span className="equipment-price-unit">
                    /day
                  </span>
                </dd>
              </div>

              <div className="equipment-information-field">
                <dt>Retired units</dt>
                <dd>{equipment.retiredQuantity}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Created on</dt>
                <dd>{formatDate(equipment.createdAt)}</dd>
              </div>

              <div className="equipment-information-field">
                <dt>Last updated</dt>
                <dd>{formatDate(equipment.updatedAt)}</dd>
              </div>

              <div className="equipment-information-field full-width">
                <dt>Description</dt>

                <dd className="equipment-description">
                  {equipment.description ||
                    "No description provided."}
                </dd>
              </div>
            </dl>
          </section>

          {/* Date-based availability */}
          <EquipmentAvailability
            key={`${equipment.id}-${refreshKey}`}
            equipment={equipment}
          />

          {/* Physical equipment units */}
          <section
            className="equipment-inventory"
            aria-busy={tableLoading}
          >
            <div className="equipment-inventory-header">
              <div>
                <h2>Equipment units</h2>

                <p>
                  Individual physical units associated with
                  this equipment.
                </p>
              </div>

              <div className="equipment-units-actions">
                <span className="equipment-type-count">
                  {totalAssociatedUnits} units
                </span>

                <button
                  type="button"
                  className="equipment-primary-button"
                  onClick={() => setShowUnitForm(true)}
                  disabled={
                    !equipment.isActive ||
                    loading ||
                    Boolean(error)
                  }
                  title={
                    !equipment.isActive
                      ? "Reactivate this equipment before adding units"
                      : "Add equipment units"
                  }
                >
                  <Plus size={18} />
                  Add units
                </button>
              </div>
            </div>

            {/* Search and filters */}
            {totalAssociatedUnits > 0 && (
              <EquipmentUnitFilters
                search={search}
                setSearch={handleSearchChange}
                statusFilter={statusFilter}
                setStatusFilter={handleStatusChange}
                conditionFilter={conditionFilter}
                setConditionFilter={handleConditionChange}
                onReset={resetFilters}
              />
            )}

            {/* Table error */}
            {tableError && (
              <div className="equipment-table-error">
                <div
                  className="equipment-error"
                  role="alert"
                >
                  {tableError}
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
              </div>
            )}

            {/* Initial table loading */}
            {isInitialTableLoading && (
              <div className="equipment-message">
                Loading equipment units...
              </div>
            )}

            {/* Equipment units table */}
            {hasTableLoaded && (
              <div
                className={`equipment-table-content ${tableLoading || tableError
                    ? "is-loading"
                    : ""
                  }`}
                inert={tableLoading || Boolean(tableError)}
              >
                <EquipmentUnitTable
                  equipmentId={id}
                  units={units}
                  totalAssociatedUnits={totalAssociatedUnits}
                  sortBy={sortBy}
                  sortDescending={sortDescending}
                  onSort={handleSort}
                  onReset={resetFilters}
                  formatDate={formatDate}
                  formatPrice={formatPrice}
                />
              </div>
            )}

            {/* Pagination */}
            {hasTableLoaded && totalAssociatedUnits > 0 && (
              <Pagination
                page={pagination.page}
                pageSize={pagination.pageSize}
                totalCount={pagination.totalCount}
                totalPages={pagination.totalPages}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
                loading={tableLoading || Boolean(tableError)}
              />
            )}
          </section>
        </>
      )}

      {/* Edit equipment form */}
      {showEquipmentForm && equipment && (
        <EquipmentForm
          equipment={equipment}
          categories={categories}
          onClose={handleEquipmentFormClose}
          onSuccess={handleEquipmentSaved}
        />
      )}

      {/* Add equipment units form */}
      {showUnitForm && equipment && (
        <EquipmentUnitForm
          equipment={equipment}
          onClose={() => setShowUnitForm(false)}
          onSuccess={handleUnitsAdded}
        />
      )}

      {/* Equipment action confirmation */}
      {pendingAction && equipment && (
        <ConfirmationDialog
          {...equipmentActions[pendingAction]}
          submitting={processingAction}
          error={actionError}
          onClose={handleCloseActionDialog}
          onConfirm={() => {
            if (pendingAction === "deleteBlocked") {
              if (equipment.isActive) {
                handleSelectAction("deactivate");
              } else {
                handleCloseActionDialog();
              }

              return;
            }

            handleConfirmAction();
          }}
        />
      )}
    </main>
  );
}

export default EquipmentDetailsPage;