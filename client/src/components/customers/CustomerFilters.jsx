import { Search, X } from "lucide-react";
import Select from "../common/Select";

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
    statusFilter !== "active" ||
    rentalActivityFilter !== "all";

  const statusOptions = [
    { value: "all", label: "All eligibility" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Restricted" },
  ];

  const rentalActivityOptions = [
    { value: "all", label: "All rental activities" },
    { value: "Overdue", label: "Overdue" },
    { value: "Borrowing", label: "Borrowing" },
    { value: "Reserved", label: "Reserved" },
    { value: "None", label: "None" },
  ];

  return (
    <div className="filter-bar">

      {/* Search */}
      <div className="filter-search">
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

      {/* Eligibility filter */}
      <Select
        className="filter-select"
        aria-label="Filter by rental eligibility"
        value={statusFilter}
        onValueChange={setStatusFilter}
        options={statusOptions}
      />

      {/* Rental activity filter */}
      <Select
        className="filter-select"
        aria-label="Filter by rental activity"
        value={rentalActivityFilter}
        onValueChange={setRentalActivityFilter}
        options={rentalActivityOptions}
      />

      {hasFilters && (
        <button
          type="button"
          className="clear-filters"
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