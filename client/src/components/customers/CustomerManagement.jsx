import { useState, useId } from "react";

import {
  Ban,
  UserCheck,
  Trash2,
  Info,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";

import ErrorMessage from "../common/ErrorMessage";
import LoadingState from "../common/LoadingState";

import { formatCurrency } from "../../utils/formatCurrency";

// =========================
// Individual eligibility rule
// =========================

function EligibilityRule({ label, allowed }) {
  return (
    <div className="customer-eligibility-rule">
      <span>{label}</span>

      <div
        className={`customer-eligibility-result ${allowed ? "allowed" : "blocked"
          }`}
      >
        {allowed ? (
          <CheckCircle size={15} />
        ) : (
          <XCircle size={15} />
        )}

        <span>
          {allowed ? "Allowed" : "Blocked"}
        </span>
      </div>
    </div>
  );
}

// =========================
// Customer rental eligibility
// =========================

function CustomerEligibility({
  customer,
  eligibility,
  loading,
  error,
  onRetry,
}) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  const rules = [
    {
      label: "Create new rental",
      allowed: eligibility?.canCreateRental,
    },
    {
      label: "Add rental items",
      allowed: eligibility?.canAddItems,
    },
    {
      label: "Checkout equipment",
      allowed: eligibility?.canCheckout,
    },
    {
      label: "Reschedule reservations",
      allowed: eligibility?.canReschedule,
    },
    {
      label: "Replace reserved equipment",
      allowed: eligibility?.canReplace,
    },
    {
      label: "Standard rental extension",
      allowed: eligibility?.canExtend,
    },
    {
      label: "Overdue rental extension",
      allowed: eligibility?.canExtendOverdue,
    },
  ];

  const restrictionReasons =
    eligibility?.restrictionReasons ?? [];

  return (
    <div
      className="customer-eligibility-section"
      aria-busy={loading}
    >
      {/* Collapsible heading */}

      <button
        type="button"
        className="customer-eligibility-heading"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((previous) => !previous)}
      >
        <div className="customer-eligibility-heading-text">
          <span className="customer-eligibility-title">
            Rental eligibility
          </span>

          <span className="customer-eligibility-description">
            Current account-level permissions
            for rental operations.
          </span>
        </div>

        <div className="customer-eligibility-heading-actions">
          <span
            className={`status-badge with-dot ${customer.isActive ? "active" : "inactive"
              }`}
          >
            {customer.isActive
              ? "Eligible account"
              : "Restricted account"}
          </span>

          <ChevronDown
            size={18}
            className={`customer-eligibility-chevron ${expanded ? "expanded" : ""
              }`}
            aria-hidden="true"
          />
        </div>
      </button>

      {/* Collapsed restriction summary */}

      {!expanded && restrictionReasons.length > 0 && (
        <div className="customer-eligibility-collapsed-notice">
          <AlertTriangle size={15} aria-hidden="true" />

          <span>
            {restrictionReasons[0]}

            {restrictionReasons.length > 1 && (
              <span className="customer-eligibility-more-reasons">
                {" "}+{restrictionReasons.length - 1} more
              </span>
            )}
          </span>
        </div>
      )}

      {/* Loading state */}

      {loading && !eligibility && !error && (
        <LoadingState
          message="Checking rental eligibility..."
        />
      )}

      {/* Error state */}

      {error && (
        <ErrorMessage
          message={error}
          onRetry={onRetry}
          loading={loading}
        />
      )}

      {/* Unavailable state */}

      {!eligibility && !loading && !error && (
        <p className="customer-eligibility-note">
          Rental eligibility information is
          currently unavailable.
        </p>
      )}

      {/* Expandable eligibility details */}

      <div id={contentId} hidden={!expanded}>
        {expanded && eligibility && (
          <div
            className={`customer-eligibility-content ${loading || error ? "is-loading" : ""
              }`}
            inert={loading || Boolean(error)}
          >
            {/* Eligibility permissions */}

            <div className="customer-eligibility-rules">
              {rules.map((rule) => (
                <EligibilityRule
                  key={rule.label}
                  label={rule.label}
                  allowed={rule.allowed === true}
                />
              ))}
            </div>

            {/* Current restriction reasons */}

            {restrictionReasons.length > 0 && (
              <div className="customer-eligibility-warning">
                <AlertTriangle size={18} />

                <div>
                  <strong>Current restrictions</strong>

                  <ul>
                    {restrictionReasons.map(
                      (reason, index) => (
                        <li key={index}>{reason}</li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            )}

            {/* Outstanding completed rental balance */}

            {eligibility.hasOutstandingCompletedRentalBalance && (
              <div className="customer-eligibility-debt">
                <div>
                  <strong>
                    Outstanding completed rental balance
                  </strong>

                  <p>
                    This balance must be resolved
                    before additional borrowing.
                  </p>
                </div>

                <strong className="customer-eligibility-debt-amount">
                  {formatCurrency(
                    eligibility.outstandingCompletedRentalBalance
                  )}
                </strong>
              </div>
            )}

            {/* Additional explanation */}

            <p className="customer-eligibility-note">
              These permissions reflect customer-level
              eligibility. Individual rental items
              must also satisfy their own status,
              availability and operation requirements.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// =========================
// Main component
// =========================

function CustomerManagement({
  customer,
  eligibility = null,
  eligibilityLoading = false,
  eligibilityError = "",
  onRetryEligibility,
  onRestrict,
  onReactivate,
  onDelete,
  disabled = false,
}) {
  const canRestrict = customer.isActive;

  const canDelete =
    customer.totalRentals === 0;

  return (
    <section className="information-panel customer-management-panel">
      {/* Panel header */}

      <div className="information-panel-header">
        <h2>Customer management</h2>

        <p>
          Manage customer eligibility and records.
        </p>
      </div>

      <div className="customer-management-content">
        {/* Current rental eligibility */}

        <CustomerEligibility
          customer={customer}
          eligibility={eligibility}
          loading={eligibilityLoading}
          error={eligibilityError}
          onRetry={onRetryEligibility}
        />

        {/* Restrict or reactivate customer */}

        <div className="customer-management-row">
          <div className="customer-management-description">
            <h3>
              {customer.isActive
                ? "Restrict customer"
                : "Reactivate customer"}
            </h3>

            <p>
              {customer.isActive
                ? "Prevent new borrowing and rental modifications for this customer."
                : "Remove the customer's account restriction and restore rental eligibility, subject to existing rental requirements."}
            </p>

            {customer.isActive &&
              customer.hasActiveRental && (
                <div className="customer-management-notice">
                  <Info
                    size={14}
                    aria-hidden="true"
                  />

                  <span>
                    This customer has an open
                    rental. Restricting the
                    customer will preserve
                    existing reservations and
                    borrowed equipment.
                  </span>
                </div>
              )}

            {customer.isActive && (
              <div className="customer-management-notice">
                <Info
                  size={14}
                  aria-hidden="true"
                />

                <span>
                  Returns, cancellations,
                  payments and refunds will
                  remain available.
                </span>
              </div>
            )}

            {!customer.isActive && (
              <div className="customer-management-notice">
                <Info
                  size={14}
                  aria-hidden="true"
                />

                <span>
                  Reactivation does not clear
                  overdue equipment or
                  outstanding rental balances.
                </span>
              </div>
            )}
          </div>

          {customer.isActive ? (
            <button
              type="button"
              className="customer-management-button restrict"
              onClick={onRestrict}
              disabled={
                disabled ||
                !canRestrict ||
                !onRestrict
              }
            >
              <Ban
                size={16}
                aria-hidden="true"
              />

              Restrict
            </button>
          ) : (
            <button
              type="button"
              className="customer-management-button reactivate"
              onClick={onReactivate}
              disabled={
                disabled || !onReactivate
              }
            >
              <UserCheck
                size={16}
                aria-hidden="true"
              />

              Reactivate
            </button>
          )}
        </div>

        {/* Customer deletion */}

        <div className="customer-management-row">
          <div className="customer-management-description">
            <h3>Delete customer</h3>

            <p>
              Permanently remove this customer
              from the system.
            </p>

            {!canDelete && (
              <div className="customer-management-notice">
                <Info
                  size={14}
                  aria-hidden="true"
                />

                <span>
                  Customers with rental history
                  cannot be deleted.
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="customer-management-button delete"
            onClick={onDelete}
            disabled={
              disabled ||
              !canDelete ||
              !onDelete
            }
          >
            <Trash2
              size={16}
              aria-hidden="true"
            />

            Delete
          </button>
        </div>
      </div>
    </section>
  );
}

export default CustomerManagement;