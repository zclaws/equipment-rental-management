
import { Ban, UserCheck, Trash2, Info } from "lucide-react";

function CustomerManagement({
  customer,
  onRestrict,
  onReactivate,
  onDelete,
  disabled = false,
}) {
  const canRestrict =
    customer.isActive && !customer.hasActiveRental;

  const canDelete = customer.totalRentals === 0;

  return (
    <section className="equipment-information-panel customer-management-panel">
      {/* Panel header */}

      <div className="equipment-information-header">
        <h2>Customer management</h2>
        <p>Manage customer eligibility and records.</p>
      </div>

      <div className="customer-management-content">
        {/* Rental eligibility */}

        <div className="customer-management-row">
          <div className="customer-management-description">
            <h3>
              {customer.isActive
                ? "Restrict customer"
                : "Reactivate customer"}
            </h3>

            <p>
              {customer.isActive
                ? "Prevent this customer from creating new rentals."
                : "Allow this customer to create new rentals again."}
            </p>

            {customer.isActive && !canRestrict && (
              <div className="customer-management-notice">
                <Info size={14} aria-hidden="true" />

                <span>
                  This customer has an open rental and cannot
                  be restricted.
                </span>
              </div>
            )}
          </div>

          {customer.isActive ? (
            <button
              type="button"
              className="customer-management-button restrict"
              onClick={onRestrict}
              disabled={disabled || !canRestrict}
            >
              <Ban size={16} aria-hidden="true" />
              Restrict
            </button>
          ) : (
            <button
              type="button"
              className="customer-management-button reactivate"
              onClick={onReactivate}
              disabled={disabled}
            >
              <UserCheck size={16} aria-hidden="true" />
              Reactivate
            </button>
          )}
        </div>

        {/* Customer deletion */}

        <div className="customer-management-row">
          <div className="customer-management-description">
            <h3>Delete customer</h3>

            <p>
              Permanently remove this customer from the system.
            </p>

            {!canDelete && (
              <div className="customer-management-notice">
                <Info size={14} aria-hidden="true" />

                <span>
                  Customers with rental history cannot be deleted.
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="customer-management-button delete"
            onClick={onDelete}
            disabled={disabled || !canDelete}
          >
            <Trash2 size={16} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </section>
  );
}

export default CustomerManagement;
