import { Link } from "react-router-dom";

import {
  History,
  ArrowUpRight,
} from "lucide-react";

import SortableTableHeader from "../common/SortableTableHeader";
import Pagination from "../common/Pagination";
import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

import RentalStatusBadge from "../rentals/RentalStatusBadge";
import PaymentStatusBadge from "../rentals/PaymentStatusBadge";

import {
  formatRentalDate,
  formatRentalTimestamp,
} from "../../utils/rentalUtils";

import { formatCurrency } from "../../utils/formatCurrency";

// =========================
// Rental history columns
// =========================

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

// =========================
// Rental identity
// =========================

function RentalHistoryIdentity({ rental }) {
  return (
    <div className="customer-history-rental-identity">
      <Link
        to={`/rentals/${rental.id}`}
        className="customer-history-rental-link"
      >
        {rental.rentalReference ||
          rental.rentalCode}

        <ArrowUpRight size={14} />
      </Link>

      <span>
        Created{" "}
        {formatRentalTimestamp(
          rental.createdAt
        )}
      </span>
    </div>
  );
}

// =========================
// Rental item counts
// =========================

function RentalHistoryItemCounts({ rental }) {
  return (
    <div className="customer-history-item-counts">
      <strong>
        {rental.totalItems}{" "}
        {rental.totalItems === 1
          ? "item"
          : "items"}
      </strong>

      {rental.returnedItems > 0 && (
        <span className="customer-history-returned-count">
          {rental.returnedItems} returned
        </span>
      )}

      {rental.cancelledItems > 0 && (
        <span>
          {rental.cancelledItems} cancelled
        </span>
      )}
    </div>
  );
}

// =========================
// Rental status
// =========================

function RentalHistoryStatus({ rental }) {
  const closedAt =
    rental.status === "Completed"
      ? rental.completedAt
      : rental.cancelledAt;

  return (
    <div className="customer-history-status">
      <RentalStatusBadge
        status={rental.status}
      />

      {closedAt && (
        <span>
          {formatRentalTimestamp(closedAt)}
        </span>
      )}
    </div>
  );
}

// =========================
// Rental payment information
// =========================

function RentalHistoryPayment({ rental }) {
  return (
    <div className="customer-history-payment">
      <PaymentStatusBadge
        status={rental.paymentStatus}
      />

      {rental.outstandingBalance > 0 && (
        <span className="customer-history-balance">
          {formatCurrency(
            rental.outstandingBalance
          )}{" "}
          due
        </span>
      )}

      {rental.refundDue > 0 && (
        <span className="customer-history-refund">
          {formatCurrency(
            rental.refundDue
          )}{" "}
          refund due
        </span>
      )}
    </div>
  );
}

// =========================
// Main component
// =========================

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
            Previous completed and cancelled
            rentals.
          </p>
        </div>

        {hasLoaded && (
          <span className="panel-count">
            {totalCount}{" "}
            {totalCount === 1
              ? "record"
              : "records"}
          </span>
        )}
      </div>

      {/* Initial loading state */}

      {loading && !hasLoaded && !error && (
        <LoadingState
          message="Loading rental history..."
        />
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
          className={`table-content ${loading || error
              ? "is-loading"
              : ""
            }`}
          inert={loading || Boolean(error)}
        >
          <div className="table-wrapper">
            <table className="data-table customer-rental-table customer-rental-history-table">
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

                  <th scope="col">
                    Payment
                  </th>
                </tr>
              </thead>

              <tbody>
                {rentals.map((rental) => (
                  <tr key={rental.id}>
                    {/* Rental identity */}

                    <td>
                      <RentalHistoryIdentity
                        rental={rental}
                      />
                    </td>

                    {/* Rental dates */}

                    <td>
                      {formatRentalDate(
                        rental.startDate
                      )}
                    </td>

                    <td>
                      {formatRentalDate(
                        rental.lastReturnDate
                      )}
                    </td>

                    {/* Item counts */}

                    <td>
                      <RentalHistoryItemCounts
                        rental={rental}
                      />
                    </td>

                    {/* Final rental cost */}

                    <td>
                      <strong className="customer-history-total-cost">
                        {formatCurrency(
                          rental.totalCost
                        )}
                      </strong>
                    </td>

                    {/* Rental status */}

                    <td>
                      <RentalHistoryStatus
                        rental={rental}
                      />
                    </td>

                    {/* Payment information */}

                    <td>
                      <RentalHistoryPayment
                        rental={rental}
                      />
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