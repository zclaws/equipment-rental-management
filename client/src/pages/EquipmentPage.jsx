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
  getPagedEquipment,
  getEquipmentStatistics,
  getCategories
} from "../services/equipmentApi";

import EquipmentFilters from "../components/equipment/EquipmentFilters";
import EquipmentTable from "../components/equipment/EquipmentTable";
import EquipmentForm from "../components/equipment/EquipmentForm";
import Pagination from "../components/Pagination";

import useDebounce from "../hooks/useDebounce";

import "./EquipmentPage.css";

function EquipmentPage() {
  const [equipment, setEquipment] = useState([]);
  const [categories, setCategories] = useState([]);

  // Inventory statistics
  const [inventoryStatistics, setInventoryStatistics] =
    useState({
      totalQuantity: 0,
      availableQuantity: 0,
      rentedQuantity: 0,
      maintenanceQuantity: 0
    });

  // Search and filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState("all");
  const [statusFilter, setStatusFilter] =
    useState("active");

  const debouncedSearch = useDebounce(search, 300);

  // Sorting
  const [sortBy, setSortBy] = useState("name");

  const [sortDescending, setSortDescending] =
    useState(false);
  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0
  });

  // Loading states
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] =
    useState(true);

  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasTableLoaded, setHasTableLoaded] =
    useState(false);

  // Errors and refresh
  const [error, setError] = useState("");
  const [tableError, setTableError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Equipment form
  const [showEquipmentForm, setShowEquipmentForm] =
    useState(false);

  // =========================
  // Fetch statistics and categories
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function fetchInventoryData() {
      try {
        const [statisticsData, categoriesData] =
          await Promise.all([
            getEquipmentStatistics(),
            getCategories()
          ]);

        if (!cancelled) {
          setInventoryStatistics(statisticsData);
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

    fetchInventoryData();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // =========================
  // Fetch paginated equipment
  // =========================

  useEffect(() => {
    let cancelled = false;

    // Wait until the search input has settled
    if (search !== debouncedSearch) {
      return;
    }

    async function fetchEquipment() {
      try {
        const data = await getPagedEquipment({
          page,
          pageSize,
          search: debouncedSearch,
          categoryId: categoryFilter,
          status: statusFilter,
          sortBy,
          sortDescending
        });
        if (!cancelled) {
          setEquipment(data.items);

          setPagination({
            page: data.page,
            pageSize: data.pageSize,
            totalCount: data.totalCount,
            totalPages: data.totalPages
          });

          setHasTableLoaded(true);
          setTableError("");

          // Synchronize if the backend adjusted the page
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

    fetchEquipment();

    return () => {
      cancelled = true;
    };
  }, [
    page,
    pageSize,
    search,
    debouncedSearch,
    categoryFilter,
    statusFilter,
    sortBy,
    sortDescending,
    refreshKey
  ]);

  // =========================
  // Refresh and form handlers
  // =========================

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

  function handleEquipmentSaved() {
    setShowEquipmentForm(false);
    handleRefresh();
  }

  function handleEquipmentFormClose() {
    setShowEquipmentForm(false);

    // Refresh because a category may have been
    // created independently inside the form
    handleRefresh();
  }

  // =========================
  // Search and filter handlers
  // =========================

  function handleSearchChange(value) {
    if (value === search) return;

    prepareTableRequest();

    setSearch(value);
    setPage(1);
  }

  function handleCategoryChange(value) {
    if (value === categoryFilter) return;

    prepareTableRequest();

    setCategoryFilter(value);
    setPage(1);
  }

  function handleStatusChange(value) {
    if (value === statusFilter) return;

    prepareTableRequest();

    setStatusFilter(value);
    setPage(1);
  }

  function resetFilters() {
    if (
      search === "" &&
      categoryFilter === "all" &&
      statusFilter === "active" &&
      page === 1
    ) {
      return;
    }

    prepareTableRequest();

    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("active");
    setPage(1);
  }

  // =========================
  // Sorting handler
  // =========================

  function handleSort(field) {
    prepareTableRequest();

    if (sortBy === field) {
      // Reverse the current sorting direction
      setSortDescending((previous) => !previous);
    } else {
      // Select a new sorting field
      setSortBy(field);

      // Availability and status default to descending
      setSortDescending(
        field === "availability" ||
        field === "status"
      );
    }

    // Return to the first page
    setPage(1);
  }

  // =========================
  // Pagination handlers
  // =========================

  function handlePageChange(newPage) {
    if (
      newPage >= 1 &&
      newPage <= pagination.totalPages &&
      newPage !== page
    ) {
      prepareTableRequest();
      setPage(newPage);
    }
  }

  function handlePageSizeChange(newPageSize) {
    if (newPageSize === pageSize) return;

    prepareTableRequest();

    setPageSize(newPageSize);
    setPage(1);
  }

  // =========================
  // Derived loading states
  // =========================

  const isRefreshing = loading || tableLoading;

  const isInitialLoading =
    !hasLoaded && loading;

  const isInitialTableLoading =
    !hasTableLoaded && tableLoading;

  // =========================
  // Inventory statistics
  // =========================

  const statistics = [
    {
      label: "Total units",
      value: inventoryStatistics.totalQuantity,
      icon: Package,
      type: "total"
    },
    {
      label: "Available",
      value: inventoryStatistics.availableQuantity,
      icon: CheckCircle,
      type: "available"
    },
    {
      label: "Rented",
      value: inventoryStatistics.rentedQuantity,
      icon: ShoppingBag,
      type: "rented"
    },
    {
      label: "Maintenance",
      value: inventoryStatistics.maintenanceQuantity,
      icon: Wrench,
      type: "maintenance"
    }
  ];

  return (
    <div className="equipment-page">

      {/* Page header */}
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
            disabled={isRefreshing}
            title="Refresh inventory"
            aria-label="Refresh inventory"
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
            disabled={loading || !hasLoaded || Boolean(error)}
          >
            <Plus size={18} />
            Add equipment
          </button>
        </div>
      </header>

      {/* Page error */}
      {error && (
        <div className="equipment-error" role="alert">
          {error}
        </div>
      )}

      {/* Initial page loading */}
      {isInitialLoading && (
        <div
          className="equipment-message"
          role="status"
        >
          Loading equipment...
        </div>
      )}

      {/* Keep page content mounted after initial load */}
      {hasLoaded && (
        <>
          {/* Inventory statistics */}
          <section
            className="equipment-statistics"
            aria-busy={loading}
          >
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
          <section
            className="equipment-inventory"
            aria-busy={tableLoading}
          >
            <div className="equipment-inventory-header">
              <div>
                <h2>Equipment inventory</h2>

                <p>
                  View and manage equipment products.
                </p>
              </div>

              <span className="equipment-type-count">
                {pagination.totalCount} equipment{" "}
                {pagination.totalCount === 1
                  ? "type"
                  : "types"}
              </span>
            </div>

            {/* Search and filters */}
            <EquipmentFilters
              search={search}
              setSearch={handleSearchChange}
              categoryFilter={categoryFilter}
              setCategoryFilter={handleCategoryChange}
              statusFilter={statusFilter}
              setStatusFilter={handleStatusChange}
              categories={categories}
              onReset={resetFilters}
            />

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
                  <RefreshCw size={16} />
                  Try again
                </button>
              </div>
            )}

            {/* Initial table loading */}
            {isInitialTableLoading && (
              <div
                className="equipment-message"
                role="status"
              >
                Loading equipment...
              </div>
            )}

            {/* Keep existing table visible during requests */}
            {hasTableLoaded && (
              <div
                className={`equipment-table-content ${tableLoading || tableError
                  ? "is-loading"
                  : ""
                  }`}
                inert={tableLoading || Boolean(tableError)}
              >
                <EquipmentTable
                  equipment={equipment}
                  sortBy={sortBy}
                  sortDescending={sortDescending}
                  onSort={handleSort}
                />
              </div>
            )}

            {/* Pagination */}
            {hasTableLoaded && (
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

      {/* Add equipment form */}
      {showEquipmentForm && (
        <EquipmentForm
          categories={categories}
          onClose={handleEquipmentFormClose}
          onSuccess={handleEquipmentSaved}
        />
      )}

    </div>
  );
}

export default EquipmentPage;