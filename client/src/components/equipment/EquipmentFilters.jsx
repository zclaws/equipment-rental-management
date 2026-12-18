
import { Search, X } from "lucide-react";

function EquipmentFilters({
  search,
  setSearch,
  categoryFilter,
  setCategoryFilter,
  statusFilter,
  setStatusFilter,
  categories,
  onReset
}) {
  const hasFilters =
    search !== "" ||
    categoryFilter !== "all" ||
    statusFilter !== "active";

  return (
    <div className="equipment-filters">

      {/* Search */}
      <div className="equipment-search">
        <Search size={18} />

        <input
          type="search"
          placeholder="Search equipment..."
          aria-label="Search equipment"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      {/* Category filter */}
      <select
        className="equipment-filter-select"
        aria-label="Filter by category"
        value={categoryFilter}
        onChange={(event) =>
          setCategoryFilter(event.target.value)
        }
      >
        <option value="all">All categories</option>

        {categories.map((category) => (
          <option
            key={category.id}
            value={category.id}
          >
            {category.name}
          </option>
        ))}
      </select>

      {/* Status filter */}
      <select
        className="equipment-filter-select"
        aria-label="Filter by status"
        value={statusFilter}
        onChange={(event) =>
          setStatusFilter(event.target.value)
        }
      >
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          className="equipment-clear-filters"
          onClick={onReset}
        >
          <X size={16} />
          Clear
        </button>
      )}

    </div>
  );
}

export default EquipmentFilters;
