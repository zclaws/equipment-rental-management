
import { Link } from "react-router-dom";
import {
  ClipboardList,
  Package,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

// Format date-only values without timezone conversion.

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
      className="equipment-information-panel customer-current-rental"
      aria-busy={loading}
    >
      {/* Panel header */}
      <div className="equipment-information-header customer-current-rental-header">

        <div className="customer-current-rental-heading">
          <div className="customer-current-rental-title">
            <h2>Current rental</h2>

            {rental && (
              <>
                <span className="customer-rental-id-badge">
                  {rental.rentalCode}
                </span>

                <span className="customer-activity-badge borrowing">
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

            <span className="equipment-meta-dot" aria-hidden="true" />

            <span>{rental.activeItems} borrowed</span>

            <span className="equipment-meta-dot" aria-hidden="true" />

            <span>{rental.reservedItems} reserved</span>
          </div>
        )}

      </div>

      {/* Loading state */}
      {loading && !rental && !error && (
        <div className="customer-loading" role="status">
          <RefreshCw
            size={24}
            className="equipment-refresh-spinning"
            aria-hidden="true"
          />

          <p>Loading current rental...</p>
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

      {/* No current rental */}

      {!loading && !error && !rental && (
        <div className="customer-rental-empty">
          <ClipboardList size={36} aria-hidden="true" />

          <h3>No current rental</h3>

          <p>
            This customer does not have an open rental.
          </p>
        </div>
      )}

      {/* Current rental */}

      {rental && (
        <div
          className={`equipment-table-content ${loading || error ? "is-loading" : ""
            }`}
          inert={loading || Boolean(error)}
        >

          {/* Empty open rental */}

          {rental.items.length === 0 ? (
            <div className="customer-rental-empty">
              <Package size={36} aria-hidden="true" />

              <h3>No equipment added</h3>

              <p>
                This rental is open but does not contain
                any equipment yet.
              </p>
            </div>
          ) : (
            <div className="customer-table-wrapper">
              <table className="customer-rental-table">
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
                            className={`customer-activity-badge ${status.variant}`}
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
