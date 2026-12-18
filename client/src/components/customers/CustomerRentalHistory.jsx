
import {
  History,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import SortableTableHeader from "../SortableTableHeader";
import Pagination from "../Pagination";

// Format date-only values.

function formatDate(value) {
  if (!value) {
    return "—";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString(
    "en-CA",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
  );
}

// Format rental prices in Canadian dollars.

function formatCurrency(value) {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(value);
}

// Rental history table columns.

const columns = [
  {
    label: "Rental ID",
    field: "rentalId",
  },
  {
    label: "Start date",
    field: "startDate",
  },
  {
    label: "Last return",
    field: "lastReturnDate",
  },
  {
    label: "Total items",
    field: "totalItems",
  },
  {
    label: "Total cost",
    field: "totalCost",
  },
  {
    label: "Status",
    field: "status",
  },
];

function CustomerRentalHistory({
  rentals = [],
  totalCount = 0,
  totalPages = 0,
  page = 1,
  pageSize = 10,
  sortBy = "rentalId",
  sortDescending = true,
  loading = false,
  hasLoaded = false,
  error = "",
  onSort,
  onPageChange,
  onPageSizeChange,
  onRetry,
}) {
  return (
    <section
      className="equipment-information-panel customer-rental-history"
      aria-busy={loading}
    >
      {/* Panel header */}

      <div className="equipment-information-header customer-rental-history-header">
        <div>
          <h2>Rental history</h2>

          <p>
            Previous completed and cancelled rentals.
          </p>
        </div>

        {hasLoaded && (
          <span className="customer-rental-history-count">
            {totalCount}{" "}
            {totalCount === 1 ? "record" : "records"}
          </span>
        )}
      </div>

      {/* Initial loading state */}

      {loading && !hasLoaded && !error && (
        <div className="customer-loading" role="status">
          <RefreshCw
            size={24}
            className="equipment-refresh-spinning"
            aria-hidden="true"
          />

          <p>Loading rental history...</p>
        </div>
      )}

      {/* Error state */}

      {error && (
        <div className="customer-rental-error">
          <div className="customer-error" role="alert">
            <AlertCircle size={20} aria-hidden="true" />

            <span>{error}</span>

            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Empty rental history */}

      {hasLoaded &&
        !loading &&
        !error &&
        totalCount === 0 && (
          <div className="customer-rental-empty">
            <History size={36} aria-hidden="true" />

            <h3>No rental history</h3>

            <p>
              This customer does not have any completed
              or cancelled rentals yet.
            </p>
          </div>
        )}

      {/* Rental history table */}

      {hasLoaded && totalCount > 0 && (
        <div
          className={`equipment-table-content ${
            loading || error ? "is-loading" : ""
          }`}
          inert={loading || Boolean(error)}
        >
          <div className="customer-table-wrapper">
            <table className="customer-rental-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <SortableTableHeader
                      key={column.field}
                      label={column.label}
                      field={column.field}
                      sortBy={sortBy}
                      sortDescending={sortDescending}
                      onSort={onSort}
                    />
                  ))}
                </tr>
              </thead>

              <tbody>
                {rentals.map((rental) => (
                  <tr key={rental.id}>
                    <td>
                      <span className="customer-rental-code">
                        {rental.rentalCode}
                      </span>
                    </td>

                    <td>
                      {formatDate(rental.startDate)}
                    </td>

                    <td>
                      {formatDate(rental.lastReturnDate)}
                    </td>

                    <td>{rental.totalItems}</td>

                    <td>
                      {formatCurrency(rental.totalCost)}
                    </td>

                    <td>
                      <span
                        className={`customer-activity-badge ${rental.status.toLowerCase()}`}
                      >
                        {rental.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}

          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            loading={loading || Boolean(error)}
          />
        </div>
      )}
    </section>
  );
}

export default CustomerRentalHistory;
