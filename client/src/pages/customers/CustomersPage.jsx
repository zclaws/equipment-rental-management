import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

import CustomerStatistics from "../../components/customers/CustomerStatistics";
import CustomerFilters from "../../components/customers/CustomerFilters";
import CustomerTable from "../../components/customers/CustomerTable";
import CustomerForm from "../../components/customers/CustomerForm";
import Pagination from "../../components/common/Pagination";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingState from "../../components/common/LoadingState";

import useDebounce from "../../hooks/useDebounce";

import {
  getCustomerStatistics,
  getPagedCustomers,
} from "../../services/customerApi";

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
  const [statusFilter, setStatusFilter] = useState("active");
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
      statusFilter !== "active" ||
      rentalActivityFilter !== "all";

    if (!hasFilters && page === 1) return;

    prepareTableRequest();

    setSearch("");
    setStatusFilter("active");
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
    <div className="management-page">
      <header className="page-header">
        <div className="customer-page-heading">
          <h1>Customers</h1>

          <p>Manage customers and their rental activity.</p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="secondary-button"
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
                  ? "is-spinning"
                  : ""
              }
            />
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => setShowCustomerForm(true)}
          >
            <Plus size={18} aria-hidden="true" />

            Add Customer
          </button>
        </div>
      </header>

      {/* Initial page loading */}
      {isInitialLoading && (
        <LoadingState message="Loading customers..." />
      )}

      {/* Page error */}
      <ErrorMessage
        message={error}
        onRetry={handleRefresh}
        loading={isRefreshing}
      />

      {hasLoaded && (
        <>
          <CustomerStatistics statistics={statistics} />

          <section
            className="table-panel"
            aria-busy={tableLoading}
          >
            <div className="table-panel-header">
              <div>
                <h2>Customer directory</h2>

                <p>View and manage registered customers.</p>
              </div>

              <span className="panel-count">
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

            {/* Table error */}
            {tableError && (
              <div className="table-error">
                <ErrorMessage
                  message={tableError}
                  onRetry={handleTableRetry}
                  loading={tableLoading}
                />
              </div>
            )}

            {/* Initial table loading */}
            {!hasTableLoaded && tableLoading && (
              <LoadingState message="Loading customer directory..." />
            )}

            {hasTableLoaded && (
              <div
                className={`table-content ${tableLoading || tableError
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
