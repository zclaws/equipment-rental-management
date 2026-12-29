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
  statusFilter,
  search,
  rentalActivityFilter,
  paymentStatusFilter,
  sortBy,
  sortDescending,
  onSort,
  onReset,
  onViewAll,
}) {
  const navigate = useNavigate();

  const columns = [
    {
      label: "Rental",
      field: "rentalReference",
    },
    {
      label: "Customer",
      field: "customerName",
    },
    {
      label: "Items",
      field: "totalItems",
    },
    {
      label: "Status",
      field: "status",
    },
    {
      label: "Activity",
      field: "rentalActivity",
    },
    {
      label: "Total Cost",
      field: "totalCost",
    },
    {
      label: "Payment Status",
      field: "paymentStatus",
    },
  ];

  const isUnfiltered =
    search.trim() === "" &&
    statusFilter === "all" &&
    rentalActivityFilter === "all" &&
    paymentStatusFilter === "all";

  // No rental records exist.
  if (rentals.length === 0 && isUnfiltered) {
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

  // No active rentals under the default filters.
  if (rentals.length === 0 && !hasFilters) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No active rentals"
        description="There are currently no active rental records."
        action={
          <button
            type="button"
            className="secondary-button"
            onClick={onViewAll}
          >
            View all rentals
          </button>
        }
      />
    );
  }

  // No results matching the selected filters.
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
                  className={`rental-customer-name ${!rental.isCustomerActive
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