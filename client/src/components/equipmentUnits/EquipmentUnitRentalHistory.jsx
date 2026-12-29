import { Link, useNavigate } from "react-router-dom";
import {
  History,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

import SortableTableHeader from "../common/SortableTableHeader";
import Pagination from "../common/Pagination";
import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

import {
  formatRentalDate,
  formatRentalTimestamp,
  getCancellationReasonLabel,
} from "../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../utils/formatCurrency";

const columns = [
  { label: "Rental", field: "rentalId" },
  { label: "Customer", field: "customerName" },
  { label: "Scheduled period", field: "startDate" },
  { label: "Actual rental", field: "checkoutDate" },
  { label: "Status", field: "status" },
  { label: "Condition", field: "returnCondition" },
];

// =========================
// Rental reference
// =========================

function HistoryRentalReference({ record }) {
  return (
    <Link
      to={`/rentals/${record.rentalId}`}
      className="equipment-reservation-link"
      onClick={(event) => event.stopPropagation()}
    >
      {record.rentalReference ??
        `#${record.rentalId}`}
    </Link>
  );
}

// =========================
// Rental dates
// =========================

function HistoryRentalDates({
  startDate,
  endDate,
}) {
  if (!startDate && !endDate) {
    return "—";
  }

  return (
    <div className="equipment-history-dates">
      <span>
        {formatRentalDate(startDate)}
      </span>

      <span className="equipment-history-secondary">
        to {formatRentalDate(endDate)}
      </span>
    </div>
  );
}

// =========================
// Rental status
// =========================

function HistoryRentalStatus({ record }) {
  return (
    <div className="equipment-history-status">
      <span
        className={`status-badge with-dot ${record.status.toLowerCase()}`}
      >
        {record.status}
      </span>

      {record.historyEventAt && (
        <span className="equipment-history-secondary">
          {formatRentalTimestamp(
            record.historyEventAt
          )}
        </span>
      )}
    </div>
  );
}

// =========================
// Equipment condition
// =========================

function ConditionBadge({ condition }) {
  if (!condition) {
    return "—";
  }

  return (
    <span
      className={`status-badge ${condition.toLowerCase()}`}
    >
      {condition}
    </span>
  );
}

function HistoryCondition({ record }) {
  if (
    !record.checkoutCondition &&
    !record.returnCondition
  ) {
    return "—";
  }

  return (
    <div className="equipment-history-condition">
      <ConditionBadge
        condition={record.checkoutCondition}
      />

      <ArrowRight
        size={14}
        aria-hidden="true"
      />

      <ConditionBadge
        condition={record.returnCondition}
      />
    </div>
  );
}

// =========================
// Rental charges
// =========================

function HistoryRentalCharges({ record }) {
  if (record.status === "Cancelled") {
    return (
      <div className="equipment-history-charges">
        <strong>
          {formatCurrency(0)}
        </strong>

        <span className="equipment-history-secondary">
          No cancellation fee
        </span>
      </div>
    );
  }

  const baseCost = record.finalBaseCost;
  const lateFee = record.finalLateFee;
  const damageFee = Number(
    record.damageFee ?? 0
  );

  if (baseCost == null || lateFee == null) {
    return "—";
  }

  const total =
    (
      Math.round(Number(baseCost) * 100) +
      Math.round(Number(lateFee) * 100) +
      Math.round(damageFee * 100)
    ) / 100;

  return (
    <div className="equipment-history-charges">
      <strong className="equipment-history-total">
        {formatCurrency(total)}
      </strong>

      <span className="equipment-history-secondary">
        Base: {formatCurrency(baseCost)}
      </span>

      {Number(lateFee) > 0 && (
        <span className="equipment-history-fee">
          Late: {formatCurrency(lateFee)}
        </span>
      )}

      {damageFee > 0 && (
        <span className="equipment-history-fee">
          Damage: {formatCurrency(damageFee)}
        </span>
      )}
    </div>
  );
}

// =========================
// Notes and inspection
// =========================

function HistoryInspection({ record }) {
  // Cancelled reservations.

  if (record.status === "Cancelled") {
    return (
      <div className="equipment-history-inspection">
        <div className="equipment-history-note">
          <strong>Cancellation reason</strong>

          <span>
            {record.cancellationReason
              ? getCancellationReasonLabel(
                record.cancellationReason
              )
              : "—"}
          </span>
        </div>

        {record.cancellationNotes && (
          <div className="equipment-history-note">
            <strong>Cancellation notes</strong>

            <span>
              {record.cancellationNotes}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Returned rental items.

  const hasInspectionInformation =
    Boolean(record.checkoutNotes) ||
    Boolean(record.returnNotes) ||
    Boolean(record.damageFeeReason) ||
    record.maintenanceRequiredOnReturn ||
    Number(record.extensionCount ?? 0) > 0;

  if (!hasInspectionInformation) {
    return "—";
  }

  return (
    <div className="equipment-history-inspection">
      {record.checkoutNotes && (
        <div className="equipment-history-note">
          <strong>Checkout notes</strong>

          <span>{record.checkoutNotes}</span>
        </div>
      )}

      {record.returnNotes && (
        <div className="equipment-history-note">
          <strong>Return notes</strong>

          <span>{record.returnNotes}</span>
        </div>
      )}

      {record.damageFeeReason && (
        <div className="equipment-history-note">
          <strong>Damage fee reason</strong>

          <span>{record.damageFeeReason}</span>
        </div>
      )}

      {record.maintenanceRequiredOnReturn && (
        <div className="equipment-history-maintenance">
          <AlertTriangle
            size={14}
            aria-hidden="true"
          />

          <span>
            Maintenance required on return
          </span>
        </div>
      )}

      {Number(record.extensionCount ?? 0) > 0 && (
        <span className="equipment-history-secondary">
          {record.extensionCount}{" "}
          {record.extensionCount === 1
            ? "extension"
            : "extensions"}
        </span>
      )}
    </div>
  );
}

// =========================
// Main component
// =========================

function EquipmentUnitRentalHistory({
  history = [],
  pagination,
  sortBy,
  sortDescending,
  onSort,
  onPageChange,
  onPageSizeChange,
  loading,
  hasLoaded,
  error,
  onRetry,
}) {
  const navigate = useNavigate();

  return (
    <section
      className="table-panel equipment-rental-history"
      aria-busy={loading}
    >
      {/* Section header */}

      <div className="table-panel-header">
        <div>
          <h2>Rental history</h2>

          <p>
            Previous rentals, cancellations,
            equipment inspections and rental charges.
          </p>
        </div>

        <span className="panel-count">
          {pagination.totalCount}{" "}
          {pagination.totalCount === 1
            ? "record"
            : "records"}
        </span>
      </div>

      {/* Error */}

      {error && (
        <div className="table-error">
          <ErrorMessage
            message={error}
            onRetry={onRetry}
            loading={loading}
          />
        </div>
      )}

      {/* Initial loading */}

      {!hasLoaded && loading && (
        <LoadingState
          message="Loading rental history..."
        />
      )}

      {hasLoaded && (
        <>
          <div
            className={`table-content ${loading || error
              ? "is-loading"
              : ""
              }`}
            inert={loading || Boolean(error)}
          >
            {history.length === 0 ? (
              <EmptyState
                icon={History}
                title="No rental history"
                description="Returned and cancelled rentals will appear here."
              />
            ) : (
              <div className="table-wrapper">
                <table className="data-table compact-table equipment-history-table">
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <SortableTableHeader
                          key={column.field}
                          label={column.label}
                          field={column.field}
                          sortBy={sortBy}
                          sortDescending={
                            sortDescending
                          }
                          onSort={onSort}
                        />
                      ))}

                      <th scope="col">
                        Charges
                      </th>

                      <th scope="col">
                        Notes & inspection
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((record) => (
                      <tr
                        key={record.id}
                        className="clickable-row"
                        onClick={() =>
                          navigate(`/rentals/${record.rentalId}`)
                        }
                      >
                        {/* Rental reference */}

                        <td>
                          <HistoryRentalReference
                            record={record}
                          />
                        </td>

                        {/* Customer */}

                        {/* Customer */}

                        <td>
                          <Link
                            to={`/customers/${record.customerId}`}
                            className="equipment-history-customer-link"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {record.customerName}
                          </Link>
                        </td>

                        {/* Scheduled dates */}

                        <td>
                          <HistoryRentalDates
                            startDate={
                              record.startDate
                            }
                            endDate={
                              record.dueDate
                            }
                          />
                        </td>

                        {/* Actual rental dates */}

                        <td>
                          <HistoryRentalDates
                            startDate={
                              record.checkoutDate
                            }
                            endDate={
                              record.returnDate
                            }
                          />
                        </td>

                        {/* Rental status */}

                        <td>
                          <HistoryRentalStatus
                            record={record}
                          />
                        </td>

                        {/* Equipment condition */}

                        <td>
                          <HistoryCondition
                            record={record}
                          />
                        </td>

                        {/* Rental charges */}

                        <td>
                          <HistoryRentalCharges
                            record={record}
                          />
                        </td>

                        {/* Notes and inspection */}

                        <td>
                          <HistoryInspection
                            record={record}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination */}

          {pagination.totalCount > 0 && (
            <Pagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalCount={pagination.totalCount}
              totalPages={pagination.totalPages}
              onPageChange={onPageChange}
              onPageSizeChange={
                onPageSizeChange
              }
              loading={
                loading || Boolean(error)
              }
            />
          )}
        </>
      )}
    </section>
  );
}

export default EquipmentUnitRentalHistory;