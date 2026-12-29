import {
  Package,
  ChevronRight,
  SearchX
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import SortableTableHeader from "../common/SortableTableHeader";
import EmptyState from "../common/EmptyState";

import { formatCurrency } from "../../utils/formatCurrency";

function EquipmentTable({
  equipment,
  sortBy,
  sortDescending,
  onSort
}) {
  const navigate = useNavigate();

  const columns = [
    {
      label: "Equipment",
      field: "name"
    },
    {
      label: "Category",
      field: "category"
    },
    {
      label: "Daily rate",
      field: "dailyPrice"
    },
    {
      label: "Availability",
      field: "availability"
    },
    {
      label: "Status",
      field: "status"
    }
  ];

  if (equipment.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No equipment found"
        description="Try changing your search or filters."
      />
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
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

            <th aria-label="Actions"></th>
          </tr>
        </thead>

        <tbody>
          {equipment.map((item) => {
            const total = item.totalQuantity;

            const availablePercentage =
              total > 0
                ? (item.availableQuantity / total) * 100
                : 0;

            const rentedPercentage =
              total > 0
                ? (item.rentedQuantity / total) * 100
                : 0;

            const maintenancePercentage =
              total > 0
                ? (item.maintenanceQuantity / total) * 100
                : 0;

            return (
              <tr
                key={item.id}
                className="clickable-row"
                onClick={() =>
                  navigate(`/equipment/${item.id}`)
                }
              >
                {/* Equipment name */}
                <td>
                  <div className="table-identity">
                    <div className="table-identity-icon">
                      <Package size={20} />
                    </div>

                    <div className="table-identity-info">
                      <div className="table-identity-name">
                        {item.name}
                      </div>

                      <div className="table-identity-code">
                        {item.equipmentCode}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td>{item.categoryName}</td>

                {/* Daily rate */}
                <td>
                  <span className="equipment-price">
                    {formatCurrency(item.dailyPrice)}
                  </span>

                  <span className="price-unit">
                    /day
                  </span>
                </td>

                {/* Availability */}
                <td>
                  <div className="equipment-availability">
                    <span>
                      <strong>
                        {item.availableQuantity}
                      </strong>
                      {" / "}
                      {item.totalQuantity} units
                    </span>

                    <div
                      className="equipment-availability-bar"
                      role="img"
                      aria-label={`${item.availableQuantity} available, ${item.rentedQuantity} rented, ${item.maintenanceQuantity} in maintenance`}
                      title={`${item.availableQuantity} available · ${item.rentedQuantity} rented · ${item.maintenanceQuantity} maintenance`}
                    >
                      <div
                        className="equipment-availability-segment available"
                        style={{
                          width: `${availablePercentage}%`
                        }}
                      />

                      <div
                        className="equipment-availability-segment rented"
                        style={{
                          width: `${rentedPercentage}%`
                        }}
                      />

                      <div
                        className="equipment-availability-segment maintenance"
                        style={{
                          width: `${maintenancePercentage}%`
                        }}
                      />
                    </div>
                  </div>
                </td>

                {/* Status */}
                <td>
                  <span
                    className={`status-badge with-dot ${item.isActive ? "active" : "inactive"
                      }`}
                  >
                    {item.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {/* Details button */}
                <td>
                  <Link
                    to={`/equipment/${item.id}`}
                    className="table-action-button navigation-action"
                    aria-label={`View ${item.name}`}
                    title="View equipment details"
                    onClick={(event) =>
                      event.stopPropagation()
                    }
                  >
                    <ChevronRight size={20} />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default EquipmentTable;