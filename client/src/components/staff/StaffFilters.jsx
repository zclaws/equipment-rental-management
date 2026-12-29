import { Search, X } from "lucide-react";
import Select from "../common/Select";

function StaffFilters({
  search,
  setSearch,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  onReset,
}) {
  const hasFilters =
    search !== "" ||
    roleFilter !== "all" ||
    statusFilter !== "active";

  const roleOptions = [
    { value: "all", label: "All roles" },
    { value: "Admin", label: "Admin" },
    { value: "Staff", label: "Staff" },
  ];

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ];

  return (
    <div className="filter-bar">

      {/* Search */}
      <div className="filter-search">
        <Search size={18} aria-hidden="true" />

        <input
          type="search"
          placeholder="Search staff..."
          aria-label="Search staff"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      {/* Role filter */}
      <Select
        className="filter-select"
        aria-label="Filter by role"
        value={roleFilter}
        onValueChange={setRoleFilter}
        options={roleOptions}
      />

      {/* Account status filter */}
      <Select
        className="filter-select"
        aria-label="Filter by account status"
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
          <X size={16} aria-hidden="true" />
          Clear
        </button>
      )}

    </div>
  );
}

export default StaffFilters;