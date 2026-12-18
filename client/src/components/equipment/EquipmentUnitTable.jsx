import { Package, SearchX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SortableTableHeader from "../SortableTableHeader";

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
      <div className="equipment-empty">
        <Package size={36} />

        <h3>No equipment units</h3>

        <p>No physical units have been added yet.</p>
      </div>
    );
  }

  if (units.length === 0) {
    return (
      <div className="equipment-empty">
        <SearchX size={36} />

        <h3>No matching units</h3>

        <p>Try changing your search or filters.</p>

        <button
          type="button"
          className="equipment-clear-filters"
          onClick={onReset}
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="equipment-table-wrapper">
      <table className="equipment-table equipment-units-table">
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
              className="equipment-clickable-row"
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
                  className={`equipment-condition-badge ${unit.condition.toLowerCase()}`}
                >
                  {unit.condition}
                </span>
              </td>

              <td>
                <span
                  className={`equipment-unit-status ${unit.status.toLowerCase()}`}
                >
                  <span className="equipment-status-dot" />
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