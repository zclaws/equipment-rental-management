import { Link } from "react-router-dom";

import {
  ClipboardList,
  Package,
  CalendarClock,
  CalendarX,
  AlertTriangle,
  PackageCheck,
  XCircle,
  ArrowUpRight,
  Plus,
} from "lucide-react";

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
// Rental status statistics
// =========================

function CurrentRentalStatistics({ rental }) {
  const statistics = [
    {
      label: "Reserved",
      value: rental.validReservedItems ?? 0,
      icon: CalendarClock,
      variant: "reserved",
    },
    {
      label: "Expired",
      value: rental.expiredItems ?? 0,
      icon: CalendarX,
      variant: "expired",
    },
    {
      label: "Borrowed",
      value: rental.borrowedItems ?? 0,
      icon: Package,
      variant: "borrowing",
    },
    {
      label: "Overdue",
      value: rental.overdueItems ?? 0,
      icon: AlertTriangle,
      variant: "overdue",
    },
    {
      label: "Returned",
      value: rental.returnedItems ?? 0,
      icon: PackageCheck,
      variant: "returned",
    },
    {
      label: "Cancelled",
      value: rental.cancelledItems ?? 0,
      icon: XCircle,
      variant: "cancelled",
    },
  ];

  return (
    <div className="customer-current-rental-statistics">
      {statistics.map(
        ({ label, value, icon: Icon, variant }) => (
          <div
            key={label}
            className="customer-current-rental-stat"
          >
            <div className="customer-current-rental-stat-header">
              <span>{label}</span>

              <div
                className={`customer-current-rental-stat-icon ${variant}`}
              >
                <Icon size={17} />
              </div>
            </div>

            <strong>{value}</strong>
          </div>
        )
      )}
    </div>
  );
}

// =========================
// Outstanding rental items
// =========================

function OutstandingRentalItems({ items }) {
  const outstandingItems = items.filter(
    (item) =>
      item.status === "Reserved" ||
      item.status === "Active"
  );

  return (
    <div className="customer-current-rental-section">
      <div className="customer-current-rental-section-heading">
        <h3>Outstanding rental items</h3>

        <span>
          {outstandingItems.length}{" "}
          {outstandingItems.length === 1
            ? "item"
            : "items"}
        </span>
      </div>

      {outstandingItems.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No outstanding equipment"
          description="There are no remaining reservations or borrowed equipment."
          compact
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table customer-rental-table">
            <thead>
              <tr>
                <th scope="col">Equipment</th>
                <th scope="col">Start date</th>
                <th scope="col">Due date</th>
                <th scope="col">Daily price</th>
                <th scope="col">Status</th>
              </tr>
            </thead>

            <tbody>
              {outstandingItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="customer-rental-equipment">
                      <Link
                        to={`/equipment/${item.equipmentId}`}
                        className="customer-rental-equipment-name"
                      >
                        {item.equipmentName}
                      </Link>

                      <Link
                        to={`/equipment/${item.equipmentId}/units/${item.equipmentUnitId}`}
                        className="customer-rental-asset-tag"
                      >
                        {item.assetTag}
                      </Link>
                    </div>
                  </td>

                  <td>
                    {formatRentalDate(item.startDate)}
                  </td>

                  <td
                    className={
                      item.isOverdue
                        ? "customer-rental-overdue-date"
                        : ""
                    }
                  >
                    {formatRentalDate(item.dueDate)}
                  </td>

                  <td>
                    {formatCurrency(item.dailyPrice)}
                  </td>

                  <td>
                    <span
                      className={`status-badge with-dot ${item.displayStatus.toLowerCase()}`}
                    >
                      {item.displayStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// =========================
// Rental financial summary
// =========================

function CurrentRentalFinancialSummary({ rental }) {
  const summary = rental.financialSummary;

  if (!summary) {
    return null;
  }

  return (
    <div className="customer-current-rental-section">
      <div className="customer-current-rental-section-heading">
        <h3>Financial summary</h3>

        <PaymentStatusBadge
          status={summary.paymentStatus}
        />
      </div>

      <div className="customer-current-rental-financial-grid">
        <div className="customer-current-rental-financial-item">
          <span>
            {summary.isFinalized
              ? "Rental total"
              : "Estimated rental total"}
          </span>

          <strong>
            {formatCurrency(summary.totalCost)}
          </strong>
        </div>

        <div className="customer-current-rental-financial-item">
          <span>Net payments</span>

          <strong>
            {formatCurrency(summary.netPayments)}
          </strong>
        </div>

        <div className="customer-current-rental-financial-item">
          <span>Outstanding balance</span>

          <strong
            className={
              summary.outstandingBalance > 0
                ? "customer-rental-balance-due"
                : ""
            }
          >
            {formatCurrency(
              summary.outstandingBalance
            )}
          </strong>
        </div>

        {summary.refundDue > 0 && (
          <div className="customer-current-rental-financial-item">
            <span>Refund due</span>

            <strong className="customer-rental-refund-due">
              {formatCurrency(summary.refundDue)}
            </strong>
          </div>
        )}
      </div>

      {!summary.isFinalized && (
        <p className="customer-current-rental-financial-note">
          The rental total may change due to
          extensions, late fees, damage fees or
          cancellations.
        </p>
      )}
    </div>
  );
}

// =========================
// Main component
// =========================

function CustomerCurrentRental({
  rental,
  loading = false,
  error = "",
  onRetry,
  eligibility = null,
  onCreateRental,
}) {
  const canCreateRental =
    eligibility?.canCreateRental === true &&
    typeof onCreateRental === "function";

  return (
    <section
      className="information-panel customer-current-rental"
      aria-busy={loading}
    >
      {/* Panel header */}

      <div className="information-panel-header customer-current-rental-header">
        <div className="customer-current-rental-heading">
          <div className="customer-current-rental-title">
            <h2>Current rental</h2>

            {rental && (
              <>
                <Link
                  to={`/rentals/${rental.id}`}
                  className="customer-rental-id-badge"
                >
                  {rental.rentalReference ||
                    rental.rentalCode}
                </Link>

                <RentalStatusBadge
                  status={rental.status}
                />
              </>
            )}
          </div>

          <p>
            Equipment associated with the
            customer's open rental.
          </p>
        </div>

        {rental && (
          <div className="customer-rental-summary-counts">
            <strong>
              {rental.totalItems}{" "}
              {rental.totalItems === 1
                ? "item"
                : "items"}
            </strong>
          </div>
        )}
      </div>

      {/* Loading state */}

      {loading && !rental && !error && (
        <LoadingState
          message="Loading current rental..."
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

      {/* No current rental */}

      {!loading && !error && !rental && (
        <EmptyState
          icon={ClipboardList}
          title="No current rental"
          description="This customer does not have an open rental."
          compact
          action={
            canCreateRental ? (
              <button
                type="button"
                className="primary-button"
                onClick={onCreateRental}
              >
                <Plus size={17} />
                Create Rental
              </button>
            ) : null
          }
        />
      )}

      {/* Current rental */}

      {rental && (
        <div
          className={`table-content customer-current-rental-content ${
            loading || error ? "is-loading" : ""
          }`}
          inert={loading || Boolean(error)}
        >
          {/* Rental information */}

          <div className="customer-current-rental-meta">
            <span>
              Created{" "}
              {formatRentalTimestamp(
                rental.createdAt
              )}
            </span>

            <Link
              to={`/rentals/${rental.id}`}
              className="secondary-button customer-view-rental-button"
            >
              View Rental Details
              <ArrowUpRight size={17} />
            </Link>
          </div>

          {/* Rental statistics */}

          <CurrentRentalStatistics
            rental={rental}
          />

          {/* Overdue warning */}

          {rental.overdueItems > 0 && (
            <div className="customer-current-rental-warning">
              <AlertTriangle size={18} />

              <div>
                <strong>
                  Overdue equipment
                </strong>

                <p>
                  This customer has{" "}
                  {rental.overdueItems} overdue{" "}
                  {rental.overdueItems === 1
                    ? "item"
                    : "items"}
                  . Additional borrowing is
                  restricted until the overdue
                  equipment is resolved.
                </p>
              </div>
            </div>
          )}

          {/* Expired reservation warning */}

          {rental.expiredItems > 0 && (
            <div className="customer-current-rental-warning">
              <CalendarX size={18} />

              <div>
                <strong>
                  Expired reservations
                </strong>

                <p>
                  Expired reservations must be
                  rescheduled or cancelled before
                  checkout.
                </p>
              </div>
            </div>
          )}

          {/* Outstanding equipment */}

          <OutstandingRentalItems
            items={rental.items ?? []}
          />

          {/* Financial information */}

          <CurrentRentalFinancialSummary
            rental={rental}
          />
        </div>
      )}
    </section>
  );
}

export default CustomerCurrentRental;