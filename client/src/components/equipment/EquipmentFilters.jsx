import { Search, X } from "lucide-react";
import Select from "../common/Select";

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

  const categoryOptions = [
    { value: "all", label: "All categories" },
    ...categories.map((category) => ({
      value: String(category.id),
      label: category.name
    }))
  ];

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" }
  ];

  return (
    <div className="filter-bar">

      {/* Search */}
      <div className="filter-search">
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
      <Select
        className="filter-select"
        aria-label="Filter by category"
        value={categoryFilter}
        onValueChange={setCategoryFilter}
        options={categoryOptions}
      />

      {/* Status filter */}
      <Select
        className="filter-select"
        aria-label="Filter by status"
        value={statusFilter}
        onValueChange={setStatusFilter}
        options={statusOptions}
      />

      {hasFilters && (
        <button
          type="button"
          className="clear-filters"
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