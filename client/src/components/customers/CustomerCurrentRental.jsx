import { Link } from "react-router-dom";

import {
  ClipboardList,
  Package,
} from "lucide-react";

import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

import { formatDate } from "../../utils/formatDate";
import { formatCurrency } from "../../utils/formatCurrency";

// Determine the displayed rental item status.
function getItemStatus(item) {
  if (item.isOverdue) {
    return {
      label: "Overdue",
      variant: "overdue",
    };
  }

  if (item.status === "Active") {
    return {
      label: "Borrowed",
      variant: "borrowing",
    };
  }

  return {
    label: item.status,
    variant: item.status.toLowerCase(),
  };
}

function CustomerCurrentRental({
  rental,
  loading = false,
  error = "",
  onRetry,
}) {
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
                <span className="customer-rental-id-badge">
                  {rental.rentalCode}
                </span>

                <span className="status-badge with-dot borrowing">
                  {rental.status}
                </span>
              </>
            )}
          </div>

          <p>
            Equipment associated with the customer's open rental.
          </p>
        </div>

        {rental && (
          <div className="customer-rental-summary-counts">
            <strong>
              {rental.totalItems} {rental.totalItems === 1 ? "item" : "items"}
            </strong>

            <span className="meta-dot" aria-hidden="true" />

            <span>{rental.activeItems} borrowed</span>

            <span className="meta-dot" aria-hidden="true" />

            <span>{rental.reservedItems} reserved</span>
          </div>
        )}

      </div>

      {/* Loading state */}
      {loading && !rental && !error && (
        <LoadingState message="Loading current rental..." />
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
        />
      )}

      {/* Current rental */}
      {rental && (
        <div
          className={`table-content ${loading || error ? "is-loading" : ""
            }`}
          inert={loading || Boolean(error)}
        >

          {/* Empty open rental */}
          {rental.items.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No equipment added"
              description="This rental is open but does not contain any equipment yet."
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
                  {rental.items.map((item) => {
                    const status = getItemStatus(item);

                    return (
                      <tr key={item.id}>
                        {/* Equipment information */}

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
                          {formatDate(item.startDate)}
                        </td>

                        <td
                          className={
                            item.isOverdue
                              ? "customer-rental-overdue-date"
                              : ""
                          }
                        >
                          {formatDate(item.dueDate)}
                        </td>

                        <td>
                          {formatCurrency(item.dailyPrice)}
                        </td>

                        <td>
                          <span
                            className={`status-badge with-dot ${status.variant}`}
                          >
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default CustomerCurrentRental;
