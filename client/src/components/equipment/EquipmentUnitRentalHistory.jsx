import { History, ArrowRight, RefreshCw } from "lucide-react";
import SortableTableHeader from "../SortableTableHeader";
import Pagination from "../Pagination";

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
        className={`equipment-condition-badge ${condition.toLowerCase()}`}
      >
        {condition}
      </span>
    );
  }

  return (
    <section
      className="equipment-inventory equipment-rental-history"
      aria-busy={loading}
    >
      {/* Section header */}
      <div className="equipment-inventory-header">
        <div>
          <h2>Rental history</h2>

          <p>
            Previous rentals, cancellations and
            recorded equipment conditions.
          </p>
        </div>

        <span className="equipment-type-count">
          {pagination.totalCount}{" "}
          {pagination.totalCount === 1
            ? "record"
            : "records"}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="equipment-table-error">
          <div className="equipment-error" role="alert">
            {error}
          </div>

          <button
            type="button"
            className="equipment-secondary-button"
            onClick={onRetry}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </div>
      )}

      {/* Initial loading */}
      {!hasLoaded && loading && (
        <div className="equipment-message">
          Loading rental history...
        </div>
      )}

      {hasLoaded && (
        <>
          <div
            className={`equipment-table-content ${
              loading || error ? "is-loading" : ""
            }`}
            inert={loading || Boolean(error)}
          >
            {/* Empty state */}
            {history.length === 0 ? (
              <div className="equipment-empty">
                <History size={36} />

                <h3>No rental history</h3>

                <p>
                  Returned and cancelled rentals will
                  appear here.
                </p>
              </div>
            ) : (
              <div className="equipment-table-wrapper">
                <table className="equipment-table equipment-history-table">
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
                            className={`equipment-reservation-status ${record.status.toLowerCase()}`}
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