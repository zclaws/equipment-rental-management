import {
  User,
  Mail,
  Phone,
  ArrowUpRight,
  AlertTriangle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { formatPhone } from "../../utils/formatPhone";
import { formatCurrency } from "../../utils/formatCurrency";

export default function RentalCustomerInformation({
  rental,
}) {
  const navigate = useNavigate();

  const eligibility = rental.eligibility;

  const customerCode = `CUS-${String(
    rental.customerId
  ).padStart(4, "0")}`;

  const isCustomerActive = rental.isCustomerActive;

  const warnings = [];

  if (!isCustomerActive) {
    warnings.push(
      "This customer is restricted. New borrowing and rental modifications are not permitted."
    );
  }

  if (eligibility?.hasOverdueItems) {
    warnings.push(
      "This customer has overdue equipment. Some rental operations are restricted."
    );
  }

  if (eligibility?.hasOutstandingCompletedRentalBalance) {
    warnings.push(
      `This customer has an outstanding completed rental balance of ${formatCurrency(
        eligibility.outstandingCompletedRentalBalance
      )}.`
    );
  }

  return (
    <section className="rental-details-panel">
      <div className="rental-details-section-heading">
        <h2>Customer information</h2>

        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            navigate(`/customers/${rental.customerId}`)
          }
        >
          View Customer

          <ArrowUpRight
            size={16}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Customer identity */}

      <div className="rental-customer-identity">
        <div className="rental-customer-avatar">
          <User size={26} aria-hidden="true" />
        </div>

        <div className="rental-customer-identity-info">
          <h3>{rental.customerName}</h3>

          <span>{customerCode}</span>
        </div>

        <span
          className={`status-badge with-dot ${
            isCustomerActive ? "active" : "inactive"
          }`}
        >
          {isCustomerActive ? "Eligible" : "Restricted"}
        </span>
      </div>

      {/* Contact information */}

      <div className="rental-customer-contact-grid">
        <div className="rental-customer-contact">
          <Mail size={18} aria-hidden="true" />

          <div>
            <span>Email</span>

            <strong>
              {rental.customerEmail || "—"}
            </strong>
          </div>
        </div>

        <div className="rental-customer-contact">
          <Phone size={18} aria-hidden="true" />

          <div>
            <span>Phone</span>

            <strong>
              {rental.customerPhone
                ? formatPhone(rental.customerPhone)
                : "—"}
            </strong>
          </div>
        </div>
      </div>

      {/* Customer restriction warnings */}

      {warnings.length > 0 && (
        <div
          className="rental-customer-warning"
          role="status"
        >
          <AlertTriangle
            size={20}
            aria-hidden="true"
          />

          <div>
            <strong>Customer restrictions</strong>

            <ul>
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}