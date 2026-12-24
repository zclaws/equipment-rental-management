import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown
} from "lucide-react";

import "./SortableTableHeader.css";

function SortableTableHeader({
  label,
  field,
  sortBy,
  sortDescending,
  onSort
}) {
  const isSorted = sortBy === field;
  const isNameColumn = field === "name";

  const SortIcon = !isSorted
    ? ArrowUpDown
    : isNameColumn
      ? sortDescending
        ? ArrowUp
        : ArrowDown
      : sortDescending
        ? ArrowDown
        : ArrowUp;

  return (
    <th
      scope="col"
      aria-sort={
        isSorted
          ? sortDescending
            ? "descending"
            : "ascending"
          : undefined
      }
    >
      <button
        type="button"
        className={`sortable-table-header ${isSorted ? "is-sorted" : ""
          }`}
        onClick={() => onSort(field)}
      >
        <span>{label}</span>

        <SortIcon
          size={14}
          className="sortable-table-icon"
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

export default SortableTableHeader;