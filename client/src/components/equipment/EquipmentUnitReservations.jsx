import { useState } from "react";

import {
  CalendarCheck,
  AlertTriangle
} from "lucide-react";

import SortableTableHeader from "../SortableTableHeader";
import Pagination from "../Pagination";

const columns = [
  { label: "Rental ID", field: "rentalId" },
  { label: "Customer", field: "customerName" },
  { label: "Start date", field: "startDate" },
  { label: "Due date", field: "dueDate" },
  { label: "Status", field: "status" },
  { label: "Attention", field: "requiresAttention" }
];

function EquipmentUnitReservations({
  reservations,
  formatDate
}) {
  // Sorting
  const [sortBy, setSortBy] = useState("startDate");
  const [sortDescending, setSortDescending] =
    useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  function handleSort(field) {
    if (sortBy === field) {
      setSortDescending((previous) => !previous);
    } else {
      setSortBy(field);
      setSortDescending(field === "requiresAttention");
    }

    setPage(1);
  }

  function handlePageChange(newPage) {
    if (
      newPage < 1 ||
      newPage > totalPages ||
      newPage === currentPage
    ) {
      return;
    }

    setPage(newPage);
  }

  function handlePageSizeChange(newPageSize) {
    if (newPageSize === pageSize) {
      return;
    }

    setPageSize(newPageSize);
    setPage(1);
  }

  // Compare reservations by the selected field
  function compareReservations(a, b) {
    switch (sortBy) {
      case "rentalId":
        return a.rentalId - b.rentalId;

      case "customerName":
        return a.customerName.localeCompare(
          b.customerName,
          "en",
          { sensitivity: "base" }
        );

      case "dueDate":
        return a.dueDate.localeCompare(b.dueDate);

      case "status":
        return a.status.localeCompare(b.status);

      case "requiresAttention":
        return (
          Number(a.requiresAttention) -
          Number(b.requiresAttention)
        );

      case "startDate":
      default:
        return a.startDate.localeCompare(b.startDate);
    }
  }

  // Step 1: Sort reservations
  const sortedReservations = [...reservations].sort(
    (a, b) => {
      const comparison = compareReservations(a, b);

      if (comparison !== 0) {
        return sortDescending
          ? -comparison
          : comparison;
      }

      // Consistent ordering when values are equal
      return (
        a.startDate.localeCompare(b.startDate) ||
        a.id - b.id
      );
    }
  );

  // Step 2: Calculate pagination
  const totalCount = sortedReservations.length;

  const totalPages = Math.ceil(
    totalCount / pageSize
  );

  const currentPage = Math.min(
    page,
    Math.max(1, totalPages)
  );

  // Step 3: Select records for the current page
  const paginatedReservations = sortedReservations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <section className="equipment-inventory">
      <div className="equipment-inventory-header">
        <div>
          <h2>Current and upcoming rentals</h2>

          <p>
            Outstanding reservations and rentals
            for this unit.
          </p>
        </div>

        <span className="equipment-type-count">
          {totalCount}{" "}
          {totalCount === 1 ? "record" : "records"}
        </span>
      </div>

      {totalCount === 0 ? (
        <div className="equipment-empty">
          <CalendarCheck size={36} />

          <h3>No outstanding rentals</h3>

          <p>
            This unit has no active rentals
            or reservations.
          </p>
        </div>
      ) : (
        <>
          <div className="equipment-table-wrapper">
            <table className="equipment-table equipment-reservations-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <SortableTableHeader
                      key={column.field}
                      label={column.label}
                      field={column.field}
                      sortBy={sortBy}
                      sortDescending={sortDescending}
                      onSort={handleSort}
                    />
                  ))}
                </tr>
              </thead>

              <tbody>
                {paginatedReservations.map(
                  (reservation) => (
                    <tr key={reservation.id}>
                      <td>
                        #{reservation.rentalId}
                      </td>

                      <td>
                        {reservation.customerName}
                      </td>

                      <td>
                        {formatDate(reservation.startDate)}
                      </td>

                      <td>
                        {formatDate(reservation.dueDate)}
                      </td>

                      <td>
                        <span
                          className={`equipment-reservation-status ${reservation.status.toLowerCase()}`}
                        >
                          {reservation.status}
                        </span>
                      </td>

                      <td>
                        {reservation.requiresAttention ? (
                          <span className="equipment-reservation-warning">
                            <AlertTriangle size={16} />
                            Requires attention
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={currentPage}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </>
      )}
    </section>
  );
}

export default EquipmentUnitReservations;