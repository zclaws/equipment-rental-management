import {
  Package,
  ChevronRight,
  SearchX
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import SortableTableHeader from "../SortableTableHeader";

function EquipmentTable({
  equipment,
  sortBy,
  sortDescending,
  onSort
}) {
  const navigate = useNavigate();

  function formatPrice(price) {
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD"
    }).format(price);
  }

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
      <div className="equipment-empty">
        <SearchX size={36} />

        <h3>No equipment found</h3>

        <p>
          Try changing your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="equipment-table-wrapper">
      <table className="equipment-table">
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
                className="equipment-clickable-row"
                onClick={() =>
                  navigate(`/equipment/${item.id}`)
                }
              >
                {/* Equipment name */}
                <td>
                  <div className="equipment-table-name">
                    <div className="equipment-product-icon">
                      <Package size={20} />
                    </div>

                    <div>
                      <div className="equipment-product-name">
                        {item.name}
                      </div>

                      <div className="equipment-product-code">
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
                    {formatPrice(item.dailyPrice)}
                  </span>

                  <span className="equipment-price-unit">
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
                    className={`equipment-status ${item.isActive ? "active" : "inactive"
                      }`}
                  >
                    <span className="equipment-status-dot" />

                    {item.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {/* Details button */}
                <td>
                  <Link
                    to={`/equipment/${item.id}`}
                    className="equipment-details-button"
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