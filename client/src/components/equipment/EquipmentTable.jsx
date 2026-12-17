
import {
  Package,
  ChevronRight,
  SearchX
} from "lucide-react";

function EquipmentTable({ equipment }) {
  function formatPrice(price) {
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD"
    }).format(price);
  }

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
            <th>Equipment</th>
            <th>Category</th>
            <th>Daily rate</th>
            <th>Availability</th>
            <th>Status</th>
            <th aria-label="Actions"></th>
          </tr>
        </thead>

        <tbody>
          {equipment.map((item) => {
            const percentage =
              item.totalQuantity > 0
                ? (item.availableQuantity /
                    item.totalQuantity) * 100
                : 0;

            return (
              <tr key={item.id}>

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
                      <strong>{item.availableQuantity}</strong>
                      {" / "}
                      {item.totalQuantity} units
                    </span>

                    <div
                      className="equipment-availability-bar"
                      role="progressbar"
                      aria-label={`${item.name} availability`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(percentage)}
                    >
                      <div
                        className="equipment-availability-fill"
                        style={{
                          width: `${percentage}%`
                        }}
                      />
                    </div>
                  </div>
                </td>

                {/* Status */}
                <td>
                  <span
                    className={`equipment-status ${
                      item.isActive ? "active" : "inactive"
                    }`}
                  >
                    <span className="equipment-status-dot" />

                    {item.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {/* Details button */}
                <td>
                  <button
                    type="button"
                    className="equipment-details-button"
                    aria-label={`View ${item.name}`}
                    title="Equipment details coming soon"
                    disabled
                  >
                    <ChevronRight size={20} />
                  </button>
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
