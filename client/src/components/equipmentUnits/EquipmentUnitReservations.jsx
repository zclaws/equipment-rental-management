import { useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarCheck,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";

import SortableTableHeader from "../common/SortableTableHeader";
import Pagination from "../common/Pagination";
import EmptyState from "../common/EmptyState";

import {
  formatRentalDate,
} from "../../utils/rentalUtils";

const columns = [
  { label: "Rental", field: "rentalId" },
  { label: "Customer", field: "customerName" },
  { label: "Start date", field: "startDate" },
  { label: "Due date", field: "dueDate" },
  { label: "Status", field: "status" },
  { label: "Attention", field: "requiresAttention" },
];

// =========================
// Reservation status
// =========================

function ReservationStatus({ reservation }) {
  const status =
    reservation.displayStatus ??
    reservation.status;

  return (
    <span
      className={`status-badge with-dot ${status.toLowerCase()}`}
    >
      {status}
    </span>
  );
}

// =========================
// Reservation attention
// =========================

function ReservationAttention({ reservation }) {
  if (!reservation.requiresAttention) {
    return (
      <span className="equipment-reservation-no-warning">
        —
      </span>
    );
  }

  const reasons = Array.isArray(
    reservation.attentionReasons
  )
    ? reservation.attentionReasons
    : [];

  return (
    <div className="equipment-reservation-attention">
      <div className="equipment-reservation-warning">
        <AlertTriangle
          size={16}
          aria-hidden="true"
        />

        <span>Requires attention</span>
      </div>

      {reasons.length > 0 && (
        <ul className="equipment-reservation-reasons">
          {reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// =========================
// Main component
// =========================

function EquipmentUnitReservations({
  reservations = [],
}) {
  // Sorting.

  const [sortBy, setSortBy] =
    useState("startDate");

  const [sortDescending, setSortDescending] =
    useState(false);

  // Pagination.

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  function handleSort(field) {
    if (sortBy === field) {
      setSortDescending(
        (previous) => !previous
      );
    } else {
      setSortBy(field);

      setSortDescending(
        field === "requiresAttention"
      );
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
    const size = Number(newPageSize);

    if (
      size === pageSize ||
      ![10, 25, 50].includes(size)
    ) {
      return;
    }

    setPageSize(size);
    setPage(1);
  }

  // =========================
  // Compare reservations
  // =========================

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
        return a.dueDate.localeCompare(
          b.dueDate
        );

      case "status":
        return (
          a.displayStatus ?? a.status
        ).localeCompare(
          b.displayStatus ?? b.status
        );

      case "requiresAttention":
        return (
          Number(a.requiresAttention) -
          Number(b.requiresAttention)
        );

      case "startDate":
      default:
        return a.startDate.localeCompare(
          b.startDate
        );
    }
  }

  // =========================
  // Sort reservations
  // =========================

  const sortedReservations = [
    ...reservations,
  ].sort((a, b) => {
    const comparison = compareReservations(a, b);

    if (comparison !== 0) {
      return sortDescending
        ? -comparison
        : comparison;
    }

    return (
      a.startDate.localeCompare(b.startDate) ||
      a.id - b.id
    );
  });

  // =========================
  // Calculate pagination
  // =========================

  const totalCount = sortedReservations.length;

  const totalPages = Math.ceil(
    totalCount / pageSize
  );

  const currentPage = Math.min(
    page,
    Math.max(1, totalPages)
  );

  const paginatedReservations =
    sortedReservations.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
    );

  // =========================
  // Attention count
  // =========================

  const attentionCount = reservations.filter(
    (reservation) =>
      reservation.requiresAttention
  ).length;

  return (
    <section className="table-panel">
      {/* Panel header */}

      <div className="table-panel-header">
        <div>
          <h2>Current and upcoming rentals</h2>

          <p>
            Outstanding reservations and rentals
            for this unit.
          </p>
        </div>

        <span className="panel-count">
          {totalCount}{" "}
          {totalCount === 1
            ? "record"
            : "records"}
        </span>
      </div>

      {/* Attention summary */}

      {attentionCount > 0 && (
        <div className="equipment-reservations-notice">
          <AlertTriangle
            size={18}
            aria-hidden="true"
          />

          <div>
            <strong>
              {attentionCount}{" "}
              {attentionCount === 1
                ? "record requires"
                : "records require"}{" "}
              attention
            </strong>

            <p>
              Review the affected rentals before
              processing equipment checkout or
              changing reservations.
            </p>
          </div>
        </div>
      )}

      {/* Empty state */}

      {totalCount === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No outstanding rentals"
          description="This unit has no active rentals or reservations."
        />
      ) : (
        <>
          {/* Reservations table */}

          <div className="table-wrapper">
            <table className="data-table equipment-reservations-table">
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
                      {/* Rental reference */}

                      <td>
                        <Link
                          to={`/rentals/${reservation.rentalId}`}
                          className="equipment-reservation-link"
                        >
                          {reservation.rentalReference ??
                            `#${reservation.rentalId}`}

                          <ArrowUpRight
                            size={14}
                            aria-hidden="true"
                          />
                        </Link>
                      </td>

                      {/* Customer */}

                      <td>
                        {reservation.customerName}
                      </td>

                      {/* Reservation dates */}

                      <td>
                        {formatRentalDate(
                          reservation.startDate
                        )}
                      </td>

                      <td>
                        {formatRentalDate(
                          reservation.dueDate
                        )}
                      </td>

                      {/* Display status */}

                      <td>
                        <ReservationStatus
                          reservation={reservation}
                        />
                      </td>

                      {/* Attention reasons */}

                      <td>
                        <ReservationAttention
                          reservation={reservation}
                        />
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}

          <Pagination
            page={currentPage}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageSizeChange={
              handlePageSizeChange
            }
          />
        </>
      )}
    </section>
  );
}

export default EquipmentUnitReservations;