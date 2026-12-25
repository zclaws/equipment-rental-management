import { ClipboardList, SearchX } from "lucide-react";
import { useNavigate } from "react-router-dom";

import SortableTableHeader from "../common/SortableTableHeader";
import EmptyState from "../common/EmptyState";

import RentalStatusBadge from "./RentalStatusBadge";
import RentalActivityBadge from "./RentalActivityBadge";
import PaymentStatusBadge from "./PaymentStatusBadge";

import { formatCurrency } from "../../utils/formatCurrency";

export default function RentalTable({
  rentals,
  hasFilters,
  sortBy,
  sortDescending,
  onSort,
  onReset,
}) {
  const navigate = useNavigate();

  if (rentals.length === 0 && !hasFilters) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No rentals yet"
        description="Create your first rental to start managing equipment reservations."
        action={
          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/rentals/create")}
          >
            Create Rental
          </button>
        }
      />
    );
  }

  if (rentals.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No matching rentals"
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
              label="Rental"
              field="createdAt"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <th scope="col">Customer</th>

            <th scope="col">Items</th>

            <th scope="col">Status</th>

            <th scope="col">Activity</th>

            <th scope="col">Total Cost</th>

            <th scope="col">Payment Status</th>
          </tr>
        </thead>

        <tbody>
          {rentals.map((rental) => (
            <tr
              key={rental.id}
              className="clickable-row"
              onClick={() =>
                navigate(`/rentals/${rental.id}`)
              }
            >
              {/* Rental reference */}
              <td>
                <div className="table-identity">
                  <div className="table-identity-icon">
                    <ClipboardList
                      size={18}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="table-identity-info">
                    <button
                      type="button"
                      className="table-identity-name rental-reference"
                      onClick={(event) => {
                        event.stopPropagation();

                        navigate(`/rentals/${rental.id}`);
                      }}
                    >
                      {rental.rentalReference}
                    </button>
                  </div>
                </div>
              </td>

              {/* Customer */}
              <td>
                <span
                  className={`rental-customer-name ${
                    !rental.isCustomerActive
                      ? "restricted"
                      : ""
                  }`}
                  title={
                    !rental.isCustomerActive
                      ? "Customer is restricted"
                      : undefined
                  }
                >
                  {rental.customerName}
                </span>
              </td>

              {/* Total items */}
              <td>{rental.totalItems}</td>

              {/* Rental status */}
              <td>
                <RentalStatusBadge
                  status={rental.status}
                />
              </td>

              {/* Rental activity */}
              <td>
                <RentalActivityBadge rental={rental} />
              </td>

              {/* Total cost */}
              <td>
                <span className="rental-cost">
                  {formatCurrency(rental.totalCost)}
                </span>
              </td>

              {/* Payment status */}
              <td>
                <PaymentStatusBadge
                  status={rental.paymentStatus}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}