import { useEffect, useState } from "react";
import { Plus, RefreshCw, AlertCircle } from "lucide-react";

import CustomerStatistics from "../components/customers/CustomerStatistics";
import CustomerFilters from "../components/customers/CustomerFilters";
import CustomerTable from "../components/customers/CustomerTable";
import CustomerForm from "../components/customers/CustomerForm";
import Pagination from "../components/Pagination";

import useDebounce from "../hooks/useDebounce";

import {
  getCustomerStatistics,
  getPagedCustomers,
} from "../services/customerApi";

import "./EquipmentPage.css";
import "./CustomersPage.css";

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);

  const [statistics, setStatistics] = useState({
    totalCustomers: 0,
    customersBorrowing: 0,
    customersWithReservations: 0,
    customersWithOverdueRentals: 0,
  });

  // Search and filters.
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rentalActivityFilter, setRentalActivityFilter] =
    useState("all");

  const debouncedSearch = useDebounce(search);

  // Sorting.
  const [sortBy, setSortBy] = useState("rentalActivity");
  const [sortDescending, setSortDescending] = useState(true);

  // Pagination.
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });

  // Loading and error states.
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);

  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasTableLoaded, setHasTableLoaded] = useState(false);

  const [error, setError] = useState("");
  const [tableError, setTableError] = useState("");

  // Refresh controls.
  const [refreshKey, setRefreshKey] = useState(0);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  // Customer form.
  const [showCustomerForm, setShowCustomerForm] = useState(false);

  // Load customer statistics.
  useEffect(() => {
    let cancelled = false;

    async function loadStatistics() {
      try {
        const data = await getCustomerStatistics();

        if (cancelled) return;

        setStatistics(data);
        setHasLoaded(true);
        setError("");
      } catch (err) {
        if (cancelled) return;

        setError(err.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStatistics();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Load paginated customers.
  useEffect(() => {
    if (search !== debouncedSearch) {
      return;
    }

    let cancelled = false;

    async function loadCustomers() {
      try {
        const data = await getPagedCustomers({
          page,
          pageSize,
          search: debouncedSearch,
          status: statusFilter,
          rentalActivity: rentalActivityFilter,
          sortBy,
          sortDescending,
        });

        if (cancelled) return;

        setCustomers(data.items);

        setPagination({
          page: data.page,
          pageSize: data.pageSize,
          totalCount: data.totalCount,
          totalPages: data.totalPages,
        });

        setHasTableLoaded(true);
        setTableError("");

        if (data.page !== page) {
          setPage(data.page);
        }
      } catch (err) {
        if (cancelled) return;

        setTableError(err.message);
      } finally {
        if (!cancelled) {
          setTableLoading(false);
        }
      }
    }

    loadCustomers();

    return () => {
      cancelled = true;
    };
  }, [
    page,
    pageSize,
    search,
    debouncedSearch,
    statusFilter,
    rentalActivityFilter,
    sortBy,
    sortDescending,
    refreshKey,
    tableRefreshKey,
  ]);

  function prepareTableRequest() {
    setTableLoading(true);
    setTableError("");
  }

  // Refresh statistics and customer directory.
  function handleRefresh() {
    setLoading(true);
    setError("");

    prepareTableRequest();

    setRefreshKey((previous) => previous + 1);
  }

  // Customer form handler.
  function handleCustomerSaved() {
    setShowCustomerForm(false);
    handleRefresh();
  }

  // Retry only the customer directory.
  function handleTableRetry() {
    prepareTableRequest();

    setTableRefreshKey((previous) => previous + 1);
  }

  // Search.
  function handleSearchChange(value) {
    if (value === search) return;

    prepareTableRequest();

    setSearch(value);
    setPage(1);
  }

  // Eligibility filter.
  function handleStatusFilterChange(value) {
    if (value === statusFilter) return;

    prepareTableRequest();

    setStatusFilter(value);
    setPage(1);
  }

  // Rental activity filter.
  function handleRentalActivityFilterChange(value) {
    if (value === rentalActivityFilter) return;

    prepareTableRequest();

    setRentalActivityFilter(value);
    setPage(1);
  }

  // Reset search and filters.
  function handleResetFilters() {
    const hasFilters =
      search !== "" ||
      statusFilter !== "all" ||
      rentalActivityFilter !== "all";

    if (!hasFilters && page === 1) return;

    prepareTableRequest();

    setSearch("");
    setStatusFilter("all");
    setRentalActivityFilter("all");
    setPage(1);
  }

  // Sorting.
  function handleSort(field) {
    prepareTableRequest();

    if (sortBy === field) {
      setSortDescending((previous) => !previous);
    } else {
      setSortBy(field);

      setSortDescending(
        field === "totalRentals" ||
        field === "rentalActivity"
      );
    }

    setPage(1);
  }

  // Pagination.
  function handlePageChange(value) {
    if (
      value === page ||
      value < 1 ||
      value > pagination.totalPages
    ) {
      return;
    }

    prepareTableRequest();

    setPage(value);
  }

  function handlePageSizeChange(value) {
    if (value === pageSize) return;

    prepareTableRequest();

    setPageSize(value);
    setPage(1);
  }

  const isRefreshing = loading || tableLoading;
  const isInitialLoading = !hasLoaded && loading;

  return (
    <div className="customers-page">
      <header className="customer-page-header">
        <div className="customer-page-heading">
          <h1>Customers</h1>

          <p>Manage customers and their rental activity.</p>
        </div>

        <div className="customer-page-actions">
          <button
            type="button"
            className="customer-refresh-button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh customers"
            title="Refresh customers"
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
              className={
                isRefreshing
                  ? "equipment-refresh-spinning"
                  : ""
              }
            />
          </button>

          <button
            type="button"
            className="customer-add-button"
            onClick={() => setShowCustomerForm(true)}
          >
            <Plus size={18} aria-hidden="true" />

            Add Customer
          </button>
        </div>
      </header>

      {isInitialLoading && (
        <div className="customer-loading">
          <RefreshCw
            size={24}
            className="equipment-refresh-spinning"
            aria-hidden="true"
          />

          <p>Loading customers...</p>
        </div>
      )}

      {error && (
        <div className="customer-error" role="alert">
          <AlertCircle size={20} aria-hidden="true" />

          <span>{error}</span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            Retry
          </button>
        </div>
      )}

      {hasLoaded && (
        <>
          <CustomerStatistics statistics={statistics} />

          <section
            className="customer-directory"
            aria-busy={tableLoading}
          >
            <div className="customer-directory-header">
              <div>
                <h2>Customer directory</h2>

                <p>View and manage registered customers.</p>
              </div>

              <span className="customer-directory-count">
                {pagination.totalCount}{" "}
                {pagination.totalCount === 1
                  ? "customer"
                  : "customers"}
              </span>
            </div>

            <CustomerFilters
              search={search}
              setSearch={handleSearchChange}
              statusFilter={statusFilter}
              setStatusFilter={handleStatusFilterChange}
              rentalActivityFilter={rentalActivityFilter}
              setRentalActivityFilter={
                handleRentalActivityFilterChange
              }
              onReset={handleResetFilters}
            />

            {tableError && (
              <div className="customer-table-error">
                <div
                  className="customer-error"
                  role="alert"
                >
                  <AlertCircle
                    size={20}
                    aria-hidden="true"
                  />

                  <span>{tableError}</span>

                  <button
                    type="button"
                    onClick={handleTableRetry}
                    disabled={tableLoading}
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {!hasTableLoaded && tableLoading && (
              <div className="customer-loading">
                <RefreshCw
                  size={24}
                  className="equipment-refresh-spinning"
                  aria-hidden="true"
                />

                <p>Loading customer directory...</p>
              </div>
            )}

            {hasTableLoaded && (
              <div
                className={`equipment-table-content ${tableLoading || tableError
                  ? "is-loading"
                  : ""
                  }`}
                inert={Boolean(tableLoading || tableError)}
              >
                <CustomerTable
                  customers={customers}
                  totalCustomers={statistics.totalCustomers}
                  sortBy={sortBy}
                  sortDescending={sortDescending}
                  onSort={handleSort}
                  onReset={handleResetFilters}
                />

                {statistics.totalCustomers > 0 && (
                  <Pagination
                    page={pagination.page}
                    pageSize={pagination.pageSize}
                    totalCount={pagination.totalCount}
                    totalPages={pagination.totalPages}
                    onPageChange={handlePageChange}
                    onPageSizeChange={handlePageSizeChange}
                    loading={tableLoading}
                  />
                )}
              </div>
            )}
          </section>
        </>
      )}
      {/* Add customer form */}
      {showCustomerForm && (
        <CustomerForm
          onClose={() => setShowCustomerForm(false)}
          onSuccess={handleCustomerSaved}
        />
      )}
    </div>
  );
}
