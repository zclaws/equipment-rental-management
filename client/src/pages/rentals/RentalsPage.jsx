import { useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";

import RentalStatistics from "../../components/rentals/RentalStatistics";
import RentalFilters from "../../components/rentals/RentalFilters";
import RentalTable from "../../components/rentals/RentalTable";

import Pagination from "../../components/common/Pagination";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingState from "../../components/common/LoadingState";

import useDebounce from "../../hooks/useDebounce";

import {
  getRentals,
  getRentalStatistics,
} from "../../services/rentalApi";

import "./RentalsPage.css";

export default function RentalsPage() {
  const navigate = useNavigate();

  // Rental data
  const [rentals, setRentals] = useState([]);

  const [statistics, setStatistics] = useState({
    activeRentals: 0,
    reservedItems: 0,
    borrowedItems: 0,
    overdueItems: 0,
  });

  // Search and filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Active");
  const [rentalActivityFilter, setRentalActivityFilter] =
    useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] =
    useState("all");

  const debouncedSearch = useDebounce(search, 300);

  // Sorting
  const [sortBy, setSortBy] =
    useState("rentalActivity");

  const [sortDescending, setSortDescending] =
    useState(true);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 0,
  });

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);

  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasTableLoaded, setHasTableLoaded] = useState(false);

  const [error, setError] = useState("");
  const [tableError, setTableError] = useState("");

  // Refresh controls
  const [refreshKey, setRefreshKey] = useState(0);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  // =========================
  // Load statistics
  // =========================

  useEffect(() => {
    let cancelled = false;

    async function loadStatistics() {
      try {
        const data = await getRentalStatistics();

        if (cancelled) return;

        setStatistics(data);
        setHasLoaded(true);
        setError("");
      } catch (err) {
        if (cancelled) return;

        setError(
          err.message || "Failed to load rental statistics."
        );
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

  // =========================
  // Load rental table
  // =========================

  useEffect(() => {
    if (search !== debouncedSearch) return;

    let cancelled = false;

    async function loadRentals() {
      try {
        const data = await getRentals({
          page,
          pageSize,
          search: debouncedSearch,
          status: statusFilter,
          rentalActivity: rentalActivityFilter,
          paymentStatus: paymentStatusFilter,
          sortBy,
          sortDescending,
        });

        if (cancelled) return;

        setRentals(data.items);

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

        setTableError(
          err.message || "Failed to load rentals."
        );
      } finally {
        if (!cancelled) {
          setTableLoading(false);
        }
      }
    }

    loadRentals();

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
    paymentStatusFilter,
    sortBy,
    sortDescending,
    refreshKey,
    tableRefreshKey,
  ]);

  // =========================
  // Refresh handlers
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

  function handleTableRetry() {
    prepareTableRequest();

    setTableRefreshKey((previous) => previous + 1);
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

  function handleStatusChange(value) {
    if (value === statusFilter) return;

    prepareTableRequest();

    setStatusFilter(value);
    setPage(1);
  }

  function handleRentalActivityChange(value) {
    if (value === rentalActivityFilter) return;

    prepareTableRequest();

    setRentalActivityFilter(value);
    setPage(1);
  }

  function handlePaymentStatusChange(value) {
    if (value === paymentStatusFilter) return;

    prepareTableRequest();

    setPaymentStatusFilter(value);
    setPage(1);
  }

  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "Active" ||
    rentalActivityFilter !== "all" ||
    paymentStatusFilter !== "all";

  function handleResetFilters() {
    if (!hasFilters && search === "" && page === 1) return;

    prepareTableRequest();

    setSearch("");
    setStatusFilter("Active");
    setRentalActivityFilter("all");
    setPaymentStatusFilter("all");

    setPage(1);
  }

  // =========================
  // Sorting
  // =========================

  function handleSort(field) {
    prepareTableRequest();

    if (sortBy === field) {
      // Reverse the current sorting direction
      setSortDescending((previous) => !previous);
    } else {
      // Select a new sorting field
      setSortBy(field);

      // Customer names default to ascending
      setSortDescending(field !== "customerName");
    }

    // Return to the first page
    setPage(1);
  }

  // =========================
  // Pagination
  // =========================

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
    const size = Number(newPageSize);

    if (size === pageSize) return;

    prepareTableRequest();

    setPageSize(size);
    setPage(1);
  }

  // =========================
  // Derived states
  // =========================

  const isRefreshing = loading || tableLoading;
  const isInitialLoading = !hasLoaded && loading;

  // =========================
  // Page
  // =========================

  return (
    <div className="management-page">
      <header className="page-header">
        <div>
          <h1>Rentals</h1>
          <p>
            Manage equipment reservations, rentals and payments.
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh rentals"
            title="Refresh rentals"
          >
            <RefreshCw
              size={18}
              aria-hidden="true"
              className={isRefreshing ? "is-spinning" : ""}
            />
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/rentals/create")}
          >
            <Plus size={18} aria-hidden="true" />
            Create Rental
          </button>
        </div>
      </header>

      {/* Statistics loading */}
      {isInitialLoading && (
        <LoadingState message="Loading rentals..." />
      )}

      {/* Statistics error */}
      {error && (
        <ErrorMessage
          message={error}
          onRetry={handleRefresh}
          loading={loading}
        />
      )}

      {/* Statistics */}
      {hasLoaded && (
        <RentalStatistics statistics={statistics} />
      )}

      {/* Rental directory */}
      <section
        className="table-panel"
        aria-busy={tableLoading}
      >
        <div className="table-panel-header">
          <div>
            <h2>Rental directory</h2>
            <p>View and manage equipment rental records.</p>
          </div>

          <span className="panel-count">
            {pagination.totalCount}{" "}
            {pagination.totalCount === 1 ? "rental" : "rentals"}
          </span>
        </div>

        <RentalFilters
          search={search}
          setSearch={handleSearchChange}
          statusFilter={statusFilter}
          setStatusFilter={handleStatusChange}
          rentalActivityFilter={rentalActivityFilter}
          setRentalActivityFilter={handleRentalActivityChange}
          paymentStatusFilter={paymentStatusFilter}
          setPaymentStatusFilter={handlePaymentStatusChange}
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
          <LoadingState message="Loading rental records..." />
        )}

        {/* Rental table */}
        {hasTableLoaded && (
          <div
            className={`table-content ${tableLoading || tableError ? "is-loading" : ""
              }`}
            inert={Boolean(tableLoading || tableError)}
          >
            <RentalTable
              rentals={rentals}
              hasFilters={hasFilters}
              statusFilter={statusFilter}
              search={search}
              rentalActivityFilter={rentalActivityFilter}
              paymentStatusFilter={paymentStatusFilter}
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={handleSort}
              onReset={handleResetFilters}
              onViewAll={() => handleStatusChange("all")}
            />

            {pagination.totalCount > 0 && (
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
    </div>
  );
}