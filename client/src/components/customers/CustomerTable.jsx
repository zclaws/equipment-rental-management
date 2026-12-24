import { User, Users, SearchX } from "lucide-react";
import { useNavigate } from "react-router-dom";

import SortableTableHeader from "../common/SortableTableHeader";
import EmptyState from "../common/EmptyState";

import { formatPhone } from "../../utils/formatPhone";

export default function CustomerTable({
  customers,
  totalCustomers,
  sortBy,
  sortDescending,
  onSort,
  onReset,
}) {
  const navigate = useNavigate();

  if (totalCustomers === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No customers yet"
        description="Add your first customer to start managing rentals."
      />
    );
  }

  if (customers.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No matching customers"
        description="Try adjusting your search or filters."
        action={
          <button
            type="button"
            className="clear-filters"
            onClick={onReset}
          >
            Clear filters
          </button>
        }
      />
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <SortableTableHeader
              label="Customer"
              field="name"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <th scope="col">Email</th>

            <th scope="col">Phone</th>

            <SortableTableHeader
              label="Total Rentals"
              field="totalRentals"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <SortableTableHeader
              label="Rental Activity"
              field="rentalActivity"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />
          </tr>
        </thead>

        <tbody>
          {customers.map((customer) => (
            <tr
              key={customer.id}
              className="clickable-row"
              onClick={() =>
                navigate(`/customers/${customer.id}`)
              }
            >
              <td>
                <div
                  className={`table-identity customer-name-cell ${
                      !customer.isActive ? "restricted" : ""
                    }`}
                  title={
                    !customer.isActive
                      ? "Customer is restricted from creating new rentals"
                      : undefined
                  }
                >
                  <div className="table-identity-icon">
                    <User size={18} aria-hidden="true" />
                  </div>

                  <div className="table-identity-info">
                    <button
                      type="button"
                      className="table-identity-name customer-name"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/customers/${customer.id}`);
                      }}
                    >
                      {customer.fullName}
                    </button>

                    <span className="table-identity-code customer-code">
                      {customer.customerCode}
                    </span>
                  </div>
                </div>
              </td>

              <td>
                <span
                  className={
                    customer.email
                      ? "customer-contact"
                      : "customer-missing-value"
                  }
                >
                  {customer.email || "—"}
                </span>
              </td>

              <td>
                <span
                  className={
                    customer.phone
                      ? "customer-contact"
                      : "customer-missing-value"
                  }
                >
                  {formatPhone(customer.phone)}
                </span>
              </td>

              <td>{customer.totalRentals}</td>

              <td>
                <span
                  className={`status-badge with-dot ${customer.rentalActivity.toLowerCase()}`}
                >
                  {customer.rentalActivity}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}