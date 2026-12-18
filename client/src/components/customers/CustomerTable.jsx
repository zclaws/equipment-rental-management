import { User, Users, SearchX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SortableTableHeader from "../SortableTableHeader";

function formatPhone(phone) {
  if (!phone) {
    return "—";
  }

  if (/^\+1\d{10}$/.test(phone)) {
    const digits = phone.slice(2);

    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return phone;
}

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
      <div className="customer-empty-state">
        <Users size={36} aria-hidden="true" />

        <h3>No customers yet</h3>

        <p>
          Add your first customer to start managing rentals.
        </p>
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <div className="customer-empty-state">
        <SearchX size={36} aria-hidden="true" />

        <h3>No matching customers</h3>

        <p>Try adjusting your search or filters.</p>

        <button
          type="button"
          className="equipment-clear-filters"
          onClick={onReset}
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="customer-table-wrapper">
      <table className="customer-table">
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
              className="customer-table-row"
              onClick={() =>
                navigate(`/customers/${customer.id}`)
              }
            >
              <td>
                <div
                  className={`customer-name-cell ${
                    !customer.isActive ? "restricted" : ""
                  }`}
                  title={
                    !customer.isActive
                      ? "Customer is restricted from creating new rentals"
                      : undefined
                  }
                >
                  <div className="customer-avatar">
                    <User size={18} aria-hidden="true" />
                  </div>

                  <div className="customer-name-info">
                    <button
                      type="button"
                      className="customer-name"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/customers/${customer.id}`);
                      }}
                    >
                      {customer.fullName}
                    </button>

                    <span className="customer-code">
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
                  className={`customer-activity-badge ${customer.rentalActivity.toLowerCase()}`}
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