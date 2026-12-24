import { Search, X } from "lucide-react";
import Select from "../common/Select";

function EquipmentUnitFilters({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  conditionFilter,
  setConditionFilter,
  onReset
}) {
  const hasFilters =
    search !== "" ||
    statusFilter !== "all" ||
    conditionFilter !== "all";

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "Available", label: "Available" },
    { value: "Rented", label: "Rented" },
    { value: "Maintenance", label: "Maintenance" },
    { value: "Retired", label: "Retired" }
  ];

  const conditionOptions = [
    { value: "all", label: "All conditions" },
    { value: "Excellent", label: "Excellent" },
    { value: "Good", label: "Good" },
    { value: "Fair", label: "Fair" },
    { value: "Poor", label: "Poor" },
    { value: "Damaged", label: "Damaged" }
  ];

  return (
    <div className="filter-bar">

      {/* Search */}
      <div className="filter-search">
        <Search size={18} aria-hidden="true" />

        <input
          type="search"
          placeholder="Search asset tags..."
          aria-label="Search equipment units"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      {/* Status filter */}
      <Select
        className="filter-select"
        aria-label="Filter units by status"
        value={statusFilter}
        onValueChange={setStatusFilter}
        options={statusOptions}
      />

      {/* Condition filter */}
      <Select
        className="filter-select"
        aria-label="Filter units by condition"
        value={conditionFilter}
        onValueChange={setConditionFilter}
        options={conditionOptions}
      />

      {/* Reset filters */}
      {hasFilters && (
        <button
          type="button"
          className="clear-filters"
          onClick={onReset}
        >
          <X size={16} aria-hidden="true" />
          Clear filters
        </button>
      )}

    </div>
  );
}

export default EquipmentUnitFilters;