
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  CheckCircle,
  ShoppingBag,
  Wrench,
  Plus,
  RefreshCw,
  Layers
} from "lucide-react";

import {
  getEquipment,
  getCategories
} from "../services/equipmentApi";

import EquipmentFilters from "../components/equipment/EquipmentFilters";
import EquipmentTable from "../components/equipment/EquipmentTable";
import EquipmentForm from "../components/equipment/EquipmentForm";

import "./EquipmentPage.css";

function EquipmentPage() {
  const [equipment, setEquipment] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [showEquipmentForm, setShowEquipmentForm] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchEquipmentData() {
      try {
        const [equipmentData, categoriesData] =
          await Promise.all([
            getEquipment(),
            getCategories()
          ]);

        if (!cancelled) {
          setEquipment(equipmentData);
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

    fetchEquipmentData();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  function handleEquipmentSaved() {
    setShowEquipmentForm(false);
    handleRefresh();
  }

  // Inventory statistics
  const statistics = [
    {
      label: "Total units",
      value: equipment.reduce(
        (sum, item) => sum + item.totalQuantity,
        0
      ),
      icon: Package,
      type: "total"
    },
    {
      label: "Available",
      value: equipment.reduce(
        (sum, item) => sum + item.availableQuantity,
        0
      ),
      icon: CheckCircle,
      type: "available"
    },
    {
      label: "Rented",
      value: equipment.reduce(
        (sum, item) => sum + item.rentedQuantity,
        0
      ),
      icon: ShoppingBag,
      type: "rented"
    },
    {
      label: "Maintenance",
      value: equipment.reduce(
        (sum, item) => sum + item.maintenanceQuantity,
        0
      ),
      icon: Wrench,
      type: "maintenance"
    }
  ];

  // Search and filters
  const filteredEquipment = equipment.filter((item) => {
    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm) ||
      item.equipmentCode.toLowerCase().includes(searchTerm) ||
      item.categoryName?.toLowerCase().includes(searchTerm);

    const matchesCategory =
      categoryFilter === "all" ||
      item.categoryId === Number(categoryFilter);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.isActive) ||
      (statusFilter === "inactive" && !item.isActive);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus
    );
  });

  function resetFilters() {
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
  }

  return (
    <div className="equipment-page">

      <header className="equipment-page-header">
        <div>
          <div className="equipment-title-row">
            <h1>Equipment</h1>

            <Link
              to="/equipment/categories"
              className="equipment-secondary-button equipment-categories-button"
            >
              <Layers size={16} />
              Manage categories
            </Link>
          </div>

          <p>
            Manage your equipment inventory and physical units.
          </p>
        </div>

        <div className="equipment-header-actions">
          <button
            type="button"
            className="equipment-secondary-button"
            onClick={handleRefresh}
            disabled={loading}
            title="Refresh inventory"
            aria-label="Refresh inventory"
          >
            <RefreshCw size={18} />
          </button>

          <button
            type="button"
            className="equipment-primary-button"
            onClick={() => setShowEquipmentForm(true)}
            disabled={loading || Boolean(error)}
          >
            <Plus size={18} />
            Add equipment
          </button>
        </div>
      </header>

      {error && (
        <div className="equipment-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="equipment-message">
          Loading equipment...
        </div>
      ) : !error && (
        <>
          {/* Inventory statistics */}
          <section className="equipment-statistics">
            {statistics.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  className="equipment-stat-card"
                  key={stat.label}
                >
                  <div className="equipment-stat-header">
                    <span>{stat.label}</span>

                    <div
                      className={`equipment-stat-icon ${stat.type}`}
                    >
                      <Icon size={20} />
                    </div>
                  </div>

                  <strong className="equipment-stat-number">
                    {stat.value}
                  </strong>
                </div>
              );
            })}
          </section>

          {/* Equipment inventory */}
          <section className="equipment-inventory">
            <div className="equipment-inventory-header">
              <div>
                <h2>Equipment inventory</h2>

                <p>
                  View and manage equipment products.
                </p>
              </div>

              <span className="equipment-type-count">
                {equipment.length} equipment{" "}
                {equipment.length === 1 ? "type" : "types"}
              </span>
            </div>

            <EquipmentFilters
              search={search}
              setSearch={setSearch}
              categoryFilter={categoryFilter}
              setCategoryFilter={setCategoryFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              categories={categories}
              onReset={resetFilters}
            />

            <EquipmentTable equipment={filteredEquipment} />

            <div className="equipment-inventory-footer">
              Showing {filteredEquipment.length} of{" "}
              {equipment.length} equipment types
            </div>
          </section>
        </>
      )}
      {showEquipmentForm && (
        <EquipmentForm
          categories={categories}
          onClose={() => {
            setShowEquipmentForm(false);
            handleRefresh();
          }}
          onSuccess={handleEquipmentSaved}
        />
      )}

    </div>
  );
}

export default EquipmentPage;
