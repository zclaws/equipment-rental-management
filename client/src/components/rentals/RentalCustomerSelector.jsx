import { useState } from "react";
import {
  Search,
  User,
  X,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import LoadingState from "../common/LoadingState";
import ErrorMessage from "../common/ErrorMessage";

import { formatPhone } from "../../utils/formatPhone";

export default function RentalCustomerSelector({
  customers,
  selectedCustomer,
  onSelect,
  onClear,
  eligibility,
  eligibilityLoading,
  eligibilityError,
  onRetryEligibility,
  disabled = false,
}) {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim().toLowerCase();

  const filteredCustomers = customers
    .filter((customer) =>
      [
        customer.fullName,
        customer.customerCode,
        customer.email,
        customer.phone,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(normalizedSearch)
      )
    )
    .slice(0, 8);

  function handleSelect(customer) {
    setSearch("");
    onSelect(customer);
  }

  function handleClear() {
    setSearch("");
    onClear();
  }

  return (
    <section className="rental-create-panel">
      <div className="rental-section-heading">
        <h2>Customer information</h2>
        <p>Select the customer associated with this rental.</p>
      </div>

      {!selectedCustomer ? (
        <div className="rental-customer-search">
          <div className="filter-search">
            <Search size={18} aria-hidden="true" />

            <input
              type="search"
              placeholder="Search by name, customer code, email or phone..."
              aria-label="Search customers"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              disabled={disabled}
            />
          </div>

          {normalizedSearch && (
            <div className="rental-customer-results">
              {filteredCustomers.length === 0 ? (
                <p className="rental-search-empty">
                  No matching customers found.
                </p>
              ) : (
                filteredCustomers.map((customer) => (
                  <button
                    key={customer.id}
                    type="button"
                    className="rental-customer-result"
                    onClick={() => handleSelect(customer)}
                    disabled={disabled}
                  >
                    <div className="table-identity-icon">
                      <User size={18} aria-hidden="true" />
                    </div>

                    <div className="rental-customer-result-info">
                      <strong>{customer.fullName}</strong>

                      <span>
                        {customer.customerCode}
                        {customer.phone &&
                          ` · ${formatPhone(customer.phone)}`}
                      </span>
                    </div>

                    {!customer.isActive ? (
                      <span className="status-badge with-dot inactive">
                        Restricted
                      </span>
                    ) : customer.hasActiveRental ? (
                      <span className="status-badge with-dot reserved">
                        Active rental
                      </span>
                    ) : null}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="rental-selected-customer">
            <div className="table-identity-icon">
              <User size={20} aria-hidden="true" />
            </div>

            <div className="rental-customer-result-info">
              <strong>{selectedCustomer.fullName}</strong>

              <span>{selectedCustomer.customerCode}</span>

              {selectedCustomer.email && (
                <span>{selectedCustomer.email}</span>
              )}

              {selectedCustomer.phone && (
                <span>
                  {formatPhone(selectedCustomer.phone)}
                </span>
              )}
            </div>

            <button
              type="button"
              className="panel-details-link"
              onClick={handleClear}
              disabled={disabled}
            >
              <X size={16} aria-hidden="true" />
              Change
            </button>
          </div>

          {eligibilityLoading && (
            <LoadingState message="Checking customer eligibility..." />
          )}

          {eligibilityError && (
            <ErrorMessage
              message={eligibilityError}
              onRetry={onRetryEligibility}
              loading={eligibilityLoading}
            />
          )}

          {eligibility &&
            !eligibilityLoading &&
            !eligibilityError && (
              <div
                className={`rental-eligibility ${eligibility.canCreateRental
                  ? "eligible"
                  : "ineligible"
                  }`}
              >
                {eligibility.canCreateRental ? (
                  <>
                    <CheckCircle2 size={20} aria-hidden="true" />

                    <div>
                      <strong>Eligible for rental</strong>
                      <p>
                        This customer can create a new rental.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={20} aria-hidden="true" />

                    <div className="rental-eligibility-content">
                      <strong>Unable to create rental</strong>

                      {eligibility.restrictionReasons?.length > 0 ? (
                        <ul>
                          {eligibility.restrictionReasons.map(
                            (reason, index) => (
                              <li key={index}>{reason}</li>
                            )
                          )}
                        </ul>
                      ) : (
                        <p>
                          This customer is not eligible to
                          create a new rental.
                        </p>
                      )}

                      {eligibility.activeRentalId && (
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() =>
                            navigate(
                              `/rentals/${eligibility.activeRentalId}`
                            )
                          }
                          disabled={disabled}
                        >
                          View Active Rental
                          <ArrowUpRight
                            size={16}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
        </>
      )}
    </section>
  );
}