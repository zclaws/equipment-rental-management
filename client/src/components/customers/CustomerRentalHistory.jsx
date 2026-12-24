import { History } from "lucide-react";

import SortableTableHeader from "../common/SortableTableHeader";
import Pagination from "../common/Pagination";
import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

import { formatDate } from "../../utils/formatDate";
import { formatCurrency } from "../../utils/formatCurrency";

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
      className="information-panel customer-rental-history"
      aria-busy={loading}
    >
      {/* Panel header */}

      <div className="information-panel-header customer-rental-history-header">
        <div>
          <h2>Rental history</h2>

          <p>
            Previous completed and cancelled rentals.
          </p>
        </div>

        {hasLoaded && (
          <span className="panel-count">
            {totalCount}{" "}
            {totalCount === 1 ? "record" : "records"}
          </span>
        )}
      </div>

      {/* Initial loading state */}
      {loading && !hasLoaded && !error && (
        <LoadingState message="Loading rental history..." />
      )}

      {/* Error state */}
      {error && (
        <div className="section-error">
          <ErrorMessage
            message={error}
            onRetry={onRetry}
            loading={loading}
          />
        </div>
      )}

      {/* Empty rental history */}
      {hasLoaded &&
        !loading &&
        !error &&
        totalCount === 0 && (
          <EmptyState
            icon={History}
            title="No rental history"
            description="This customer does not have any completed or cancelled rentals yet."
            compact
          />
        )}

      {/* Rental history table */}

      {hasLoaded && totalCount > 0 && (
        <div
          className={`table-content ${loading || error ? "is-loading" : ""
            }`}
          inert={loading || Boolean(error)}
        >
          <div className="table-wrapper">
            <table className="data-table customer-rental-table">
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
                        className={`status-badge with-dot ${rental.status.toLowerCase()}`}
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
