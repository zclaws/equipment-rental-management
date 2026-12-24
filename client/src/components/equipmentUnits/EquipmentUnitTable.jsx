import { Package, SearchX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SortableTableHeader from "../common/SortableTableHeader";
import EmptyState from "../common/EmptyState";

const columns = [
  { label: "Asset tag", field: "assetTag" },
  { label: "Condition", field: "condition" },
  { label: "Status", field: "status" },
  { label: "Purchase date", field: "purchaseDate" },
  { label: "Purchase price", field: "purchasePrice" }
];

function EquipmentUnitTable({
  equipmentId,
  units,
  totalAssociatedUnits,
  sortBy,
  sortDescending,
  onSort,
  onReset,
  formatDate,
  formatPrice
}) {
  const navigate = useNavigate();

  if (totalAssociatedUnits === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No equipment units"
        description="No physical units have been added yet."
      />
    );
  }

  if (units.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No matching units"
        description="Try changing your search or filters."
        action={
          <button
            type="button"
            className="clear-filters"
            onClick={onReset}
          >
            Clear filters
          </button>
        }
      />
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table equipment-units-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <SortableTableHeader
                key={column.field}
                label={column.label}
                field={column.field}
                sortBy={sortBy}
                sortDescending={sortDescending}
                onSort={onSort}
              />
            ))}
          </tr>
        </thead>

        <tbody>
          {units.map((unit) => (
            <tr
              key={unit.id}
              className="clickable-row"
              onClick={() =>
                navigate(
                  `/equipment/${equipmentId}/units/${unit.id}`
                )
              }
            >
              <td>
                <div className="equipment-unit-tag">
                  <Package size={17} />
                  <strong>{unit.assetTag}</strong>
                </div>
              </td>

              <td>
                <span
                  className={`status-badge ${unit.condition.toLowerCase()}`}
                >
                  {unit.condition}
                </span>
              </td>

              <td>
                <span
                  className={`status-badge with-dot ${unit.status.toLowerCase()}`}
                >
                  {unit.status}
                </span>
              </td>

              <td>{formatDate(unit.purchaseDate)}</td>

              <td>{formatPrice(unit.purchasePrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default EquipmentUnitTable;