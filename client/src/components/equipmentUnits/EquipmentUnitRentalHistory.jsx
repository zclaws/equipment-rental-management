import { History, ArrowRight } from "lucide-react";

import SortableTableHeader from "../common/SortableTableHeader";
import Pagination from "../common/Pagination";
import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

const columns = [
  { label: "Rental ID", field: "rentalId" },
  { label: "Customer", field: "customerName" },
  { label: "Scheduled period", field: "startDate" },
  { label: "Actual rental", field: "checkoutDate" },
  { label: "Status", field: "status" },
  { label: "Condition", field: "returnCondition" }
];

function EquipmentUnitRentalHistory({
  history,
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
  formatDate
}) {
  function renderCondition(condition) {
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
            Previous rentals, cancellations and
            recorded equipment conditions.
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
        <LoadingState message="Loading rental history..." />
      )}

      {hasLoaded && (
        <>
          <div
            className={`table-content ${loading || error ? "is-loading" : ""
              }`}
            inert={loading || Boolean(error)}
          >
            {/* Empty state */}
            {history.length === 0 ? (
              <EmptyState
                icon={History}
                title="No rental history"
                description="Returned and cancelled rentals will appear here."
              />
            ) : (
              <div className="table-wrapper">
                <table className="data-table equipment-history-table">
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

                      <th scope="col">Return notes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <strong>#{record.rentalId}</strong>
                        </td>

                        <td>{record.customerName}</td>

                        {/* Scheduled dates */}
                        <td>
                          <div className="equipment-history-dates">
                            <span>
                              {formatDate(record.startDate)}
                            </span>

                            <span className="equipment-history-secondary">
                              to {formatDate(record.dueDate)}
                            </span>
                          </div>
                        </td>

                        {/* Actual checkout and return */}
                        <td>
                          {record.checkoutDate ? (
                            <div className="equipment-history-dates">
                              <span>
                                {formatDate(record.checkoutDate)}
                              </span>

                              <span className="equipment-history-secondary">
                                to {formatDate(record.returnDate)}
                              </span>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>

                        {/* Rental status */}
                        <td>
                          <span
                            className={`status-badge ${record.status.toLowerCase()}`}
                          >
                            {record.status}
                          </span>
                        </td>

                        {/* Condition change */}
                        <td>
                          {record.checkoutCondition ||
                            record.returnCondition ? (
                            <div className="equipment-history-condition">
                              {renderCondition(
                                record.checkoutCondition
                              )}

                              <ArrowRight size={14} />

                              {renderCondition(
                                record.returnCondition
                              )}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>

                        {/* Return notes */}
                        <td>
                          <span className="equipment-history-notes">
                            {record.returnNotes || "—"}
                          </span>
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
              onPageSizeChange={onPageSizeChange}
              loading={loading || Boolean(error)}
            />
          )}
        </>
      )}
    </section>
  );
}

export default EquipmentUnitRentalHistory;