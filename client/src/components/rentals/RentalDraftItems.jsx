import { Package, Trash2 } from "lucide-react";

import EmptyState from "../common/EmptyState";

import { formatCurrency } from "../../utils/formatCurrency";

import {
  calculateRentalDays,
  calculateEstimatedCost,
  formatRentalDate,
} from "../../utils/rentalUtils";

export default function RentalDraftItems({
  items,
  onRemoveItem,
  disabled = false,
}) {
  return (
    <section className="rental-create-panel">
      <div className="rental-draft-heading">
        <div className="rental-section-heading">
          <h2>Rental items</h2>
          <p>
            Review the equipment included in this rental.
          </p>
        </div>

        <span className="panel-count">
          {items.length}{" "}
          {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No equipment selected"
          description="Add available equipment units to build this rental."
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Equipment</th>
                <th scope="col">Start Date</th>
                <th scope="col">Due Date</th>
                <th scope="col">Days</th>
                <th scope="col">Daily Rate</th>
                <th scope="col">Subtotal</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => {
                const days = calculateRentalDays(
                  item.startDate,
                  item.dueDate
                );

                const subtotal = calculateEstimatedCost(
                  item.dailyPrice,
                  item.startDate,
                  item.dueDate
                );

                return (
                  <tr key={item.draftId}>
                    {/* Equipment identity */}
                    <td>
                      <div className="table-identity">
                        <div className="table-identity-icon">
                          <Package
                            size={18}
                            aria-hidden="true"
                          />
                        </div>

                        <div className="table-identity-info">
                          <span className="table-identity-name">
                            {item.equipmentName}
                          </span>

                          <span className="table-identity-code">
                            {item.assetTag}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Reservation dates */}
                    <td className="rental-draft-date">
                      {formatRentalDate(item.startDate)}
                    </td>

                    <td className="rental-draft-date">
                      {formatRentalDate(item.dueDate)}
                    </td>

                    {/* Duration */}
                    <td>{days}</td>

                    {/* Daily price */}
                    <td className="rental-draft-money">
                      {formatCurrency(item.dailyPrice)}
                    </td>

                    {/* Estimated subtotal */}
                    <td className="rental-draft-subtotal">
                      {formatCurrency(subtotal)}
                    </td>

                    {/* Remove item */}
                    <td>
                      <button
                        type="button"
                        className="rental-remove-button"
                        onClick={() =>
                          onRemoveItem(item.draftId)
                        }
                        disabled={disabled}
                        aria-label={`Remove ${item.assetTag}`}
                        title="Remove item"
                      >
                        <Trash2
                          size={17}
                          aria-hidden="true"
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}