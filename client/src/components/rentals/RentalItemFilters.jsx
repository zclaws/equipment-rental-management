export default function RentalItemFilters({
  rental,
  status,
  onStatusChange,
}) {
  const filters = [
    {
      value: "all",
      label: "All",
      count: rental.totalItems,
    },
    {
      value: "Reserved",
      label: "Reserved",
      count: rental.reservedItems,
    },
    {
      value: "Expired",
      label: "Expired",
      count: rental.expiredItems,
    },
    {
      value: "Borrowed",
      label: "Borrowed",
      count: rental.borrowedItems,
    },
    {
      value: "Overdue",
      label: "Overdue",
      count: rental.overdueItems,
    },
    {
      value: "Returned",
      label: "Returned",
      count: rental.returnedItems,
    },
    {
      value: "Cancelled",
      label: "Cancelled",
      count: rental.cancelledItems,
    },
  ];

  return (
    <div
      className="rental-item-filters"
      role="group"
      aria-label="Filter rental items by status"
    >
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          className={`rental-item-filter ${
            status === filter.value ? "selected" : ""
          }`}
          aria-pressed={status === filter.value}
          onClick={() => onStatusChange(filter.value)}
        >
          {filter.label}

          <span className="rental-item-filter-count">
            {filter.count ?? 0}
          </span>
        </button>
      ))}
    </div>
  );
}