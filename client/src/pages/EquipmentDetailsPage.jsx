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
  SearchX,
  Pencil,
  Plus
} from "lucide-react";

import {
  getEquipmentById,
  getEquipmentUnits,
  getCategories,
  updateEquipmentStatus,
  deleteEquipment
} from "../services/equipmentApi";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import EquipmentUnitFilters from "../components/equipment/EquipmentUnitFilters";
import EquipmentForm from "../components/equipment/EquipmentForm";
import EquipmentUnitForm from "../components/equipment/EquipmentUnitForm";
import EquipmentActions from "../components/equipment/EquipmentActions";
import ConfirmationDialog from "../components/ConfirmationDialog";
import EquipmentAvailability from "../components/equipment/EquipmentAvailability";


function EquipmentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [equipment, setEquipment] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [categories, setCategories] = useState([]);
  const [showEquipmentForm, setShowEquipmentForm] = useState(false);
  const [showUnitForm, setShowUnitForm] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [processingAction, setProcessingAction] = useState(false);
  const [actionError, setActionError] = useState("");


  useEffect(() => {
    let cancelled = false;

    async function fetchEquipmentDetails() {
      try {
        const [
          equipmentData,
          unitsData,
          categoriesData
        ] = await Promise.all([
          getEquipmentById(id),
          getEquipmentUnits(id),
          getCategories()
        ]);

        if (!cancelled) {
          setEquipment(equipmentData);
          setUnits(unitsData);
          setCategories(categoriesData);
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

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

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

  const filteredUnits = units.filter((unit) => {
    const matchesSearch = unit.assetTag
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      unit.status === statusFilter;

    const matchesCondition =
      conditionFilter === "all" ||
      unit.condition === conditionFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCondition
    );
  });

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setConditionFilter("all");
  }

  function handleSelectAction(action) {
    setActionError("");

    if (action === "delete" && units.length > 0) {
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
        `${equipment?.name} has ${units.length} associated ` +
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

      {/* Loading */}
      {loading && (
        <div className="equipment-message">
          Loading equipment details...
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

      {!loading && !error && equipment && (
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
                aria-label="Refresh equipment details"
                title="Refresh equipment details"
              >
                <RefreshCw size={18} />
              </button>

              <button
                type="button"
                className="equipment-primary-button"
                onClick={() => setShowEquipmentForm(true)}
              >
                <Pencil size={17} />
                Edit equipment
              </button>
              <EquipmentActions
                equipment={equipment}
                onSelectAction={handleSelectAction}
              />
            </div>
          </header>

          {/* Inventory statistics */}
          <section
            className="equipment-statistics"
            aria-label="Inventory statistics"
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
            key={equipment.id}
            equipment={equipment}
          />

          {/* Physical equipment units */}
          <section className="equipment-inventory">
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
                  {units.length} units
                </span>

                <button
                  type="button"
                  className="equipment-primary-button"
                  onClick={() => setShowUnitForm(true)}
                  disabled={!equipment.isActive}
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

            {units.length > 0 && (
              <EquipmentUnitFilters
                search={search}
                setSearch={setSearch}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                conditionFilter={conditionFilter}
                setConditionFilter={setConditionFilter}
                onReset={resetFilters}
              />
            )}

            {units.length === 0 ? (
              <div className="equipment-empty">
                <Package size={36} />

                <h3>No equipment units</h3>

                <p>
                  No physical units have been added yet.
                </p>
              </div>
            ) : filteredUnits.length === 0 ? (
              <div className="equipment-empty">
                <SearchX size={36} />

                <h3>No matching units</h3>

                <p>
                  Try changing your search or filters.
                </p>

                <button
                  type="button"
                  className="equipment-clear-filters"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="equipment-table-wrapper">
                <table className="equipment-table equipment-units-table">
                  <thead>
                    <tr>
                      <th>Asset tag</th>
                      <th>Condition</th>
                      <th>Status</th>
                      <th>Purchase date</th>
                      <th>Purchase price</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUnits.map((unit) => (
                      <tr
                        key={unit.id}
                        className="equipment-clickable-row"
                        onClick={() =>
                          navigate(`/equipment/${id}/units/${unit.id}`)
                        }
                      >
                        <td>
                          <div className="equipment-unit-tag">
                            <Package size={17} />
                            <strong>{unit.assetTag}</strong>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`equipment-condition-badge ${unit.condition.toLowerCase()}`}
                          >
                            {unit.condition}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`equipment-unit-status ${unit.status.toLowerCase()}`}
                          >
                            <span className="equipment-status-dot" />

                            {unit.status}
                          </span>
                        </td>

                        <td>
                          {formatDate(unit.purchaseDate)}
                        </td>

                        <td>
                          {formatPrice(unit.purchasePrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="equipment-inventory-footer">
              Showing {filteredUnits.length} of {units.length} units
              {" · "}
              {equipment.retiredQuantity} retired
            </div>
          </section>
        </>
      )}

      {showEquipmentForm && equipment && (
        <EquipmentForm
          equipment={equipment}
          categories={categories}
          onClose={handleEquipmentFormClose}
          onSuccess={handleEquipmentSaved}
        />
      )}

      {showUnitForm && equipment && (
        <EquipmentUnitForm
          equipment={equipment}
          onClose={() => setShowUnitForm(false)}
          onSuccess={handleUnitsAdded}
        />
      )}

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