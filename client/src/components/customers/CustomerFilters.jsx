import { Search, X } from "lucide-react";

function CustomerFilters({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  rentalActivityFilter,
  setRentalActivityFilter,
  onReset,
}) {
  const hasFilters =
    search !== "" ||
    statusFilter !== "all" ||
    rentalActivityFilter !== "all";

  return (
    <div className="equipment-filters">
      <div className="equipment-search">
        <Search size={18} aria-hidden="true" />

        <input
          type="search"
          placeholder="Search customers..."
          aria-label="Search customers"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      <select
        className="equipment-filter-select"
        aria-label="Filter by rental eligibility"
        value={statusFilter}
        onChange={(event) =>
          setStatusFilter(event.target.value)
        }
      >
        <option value="all">All eligibility</option>
        <option value="active">Eligible</option>
        <option value="inactive">Restricted</option>
      </select>

      <select
        className="equipment-filter-select"
        aria-label="Filter by rental activity"
        value={rentalActivityFilter}
        onChange={(event) =>
          setRentalActivityFilter(event.target.value)
        }
      >
        <option value="all">All rental activities</option>
        <option value="Overdue">Overdue</option>
        <option value="Borrowing">Borrowing</option>
        <option value="Reserved">Reserved</option>
        <option value="None">None</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          className="equipment-clear-filters"
          onClick={onReset}
        >
          <X size={16} aria-hidden="true" />
          Clear
        </button>
      )}
    </div>
  );
}

export default CustomerFilters;