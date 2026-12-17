import { Search, X } from "lucide-react";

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

  return (
    <div className="equipment-filters">
      {/* Search */}
      <div className="equipment-search">
        <Search size={18} />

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
      <select
        className="equipment-filter-select"
        aria-label="Filter units by status"
        value={statusFilter}
        onChange={(event) =>
          setStatusFilter(event.target.value)
        }
      >
        <option value="all">All statuses</option>
        <option value="Available">Available</option>
        <option value="Rented">Rented</option>
        <option value="Maintenance">Maintenance</option>
        <option value="Retired">Retired</option>
      </select>

      {/* Condition filter */}
      <select
        className="equipment-filter-select"
        aria-label="Filter units by condition"
        value={conditionFilter}
        onChange={(event) =>
          setConditionFilter(event.target.value)
        }
      >
        <option value="all">All conditions</option>
        <option value="Excellent">Excellent</option>
        <option value="Good">Good</option>
        <option value="Fair">Fair</option>
        <option value="Poor">Poor</option>
        <option value="Damaged">Damaged</option>
      </select>

      {/* Reset filters */}
      {hasFilters && (
        <button
          type="button"
          className="equipment-clear-filters"
          onClick={onReset}
        >
          <X size={16} />
          Clear filters
        </button>
      )}
    </div>
  );
}

export default EquipmentUnitFilters;