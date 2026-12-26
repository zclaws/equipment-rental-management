import { Package } from "lucide-react";
import EmptyState from "../common/EmptyState";

function DashboardInventory({
  inventory,
  totalEquipmentUnits,
  availableEquipmentUnits,
}) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>Inventory by category</h2>
        <p>Current physical equipment availability</p>
      </div>

      {inventory.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No inventory categories"
          description="Equipment categories will appear here."
          compact
        />
      ) : (
        <>
          <div className="inventory-categories">
            {inventory.map((category) => {
              const percentage =
                category.totalQuantity > 0
                  ? (
                      category.availableQuantity /
                      category.totalQuantity
                    ) * 100
                  : 0;

              return (
                <div
                  key={category.categoryId}
                  className="inventory-category"
                >
                  <div className="inventory-category-header">
                    <span>{category.categoryName}</span>

                    <span className="inventory-category-quantity">
                      {category.availableQuantity} /{" "}
                      {category.totalQuantity}
                    </span>
                  </div>

                  <div
                    className="inventory-bar"
                    role="progressbar"
                    aria-label={`${category.categoryName} availability`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(percentage)}
                    aria-valuetext={
                      `${category.availableQuantity} of ` +
                      `${category.totalQuantity} units available`
                    }
                  >
                    <div
                      className="inventory-bar-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="inventory-legend">
            <div className="inventory-legend-item">
              <span
                className="inventory-legend-dot available"
                aria-hidden="true"
              />
              Available
            </div>

            <div className="inventory-legend-item">
              <span
                className="inventory-legend-dot unavailable"
                aria-hidden="true"
              />
              Unavailable
            </div>
          </div>
        </>
      )}

      <div className="inventory-total">
        <span>Total available units</span>

        <strong>
          {availableEquipmentUnits} / {totalEquipmentUnits}
        </strong>
      </div>
    </section>
  );
}

export default DashboardInventory;
