import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  LogOut,
  LogIn,
  XCircle,
} from "lucide-react";

import EmptyState from "../common/EmptyState";
import RentalItemFilters from "./RentalItemFilters";
import RentalItemActions from "./RentalItemActions";

import { formatCurrency } from "../../utils/formatCurrency";

import {
  formatRentalDate,
  canCheckoutRentalItem,
  canReturnRentalItem,
  canCancelRentalItem,
  isRentalItemSelectable,
} from "../../utils/rentalUtils";

export default function RentalItemsTable({
  rental,
  disabled = false,
  onCheckout,
  onReturn,
  onCancel,
  onViewDetails,
  onReschedule,
  onReplace,
  onExtend,
}) {
  const [status, setStatus] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);

  const items = rental.rentalItems ?? [];

  // =========================
  // Filter rental items
  // =========================

  const filteredItems = items.filter(
    (item) =>
      status === "all" ||
      item.displayStatus === status
  );

  // =========================
  // Selectable rental items
  // =========================

  const selectableItems = filteredItems.filter(
    (item) => isRentalItemSelectable(item, rental)
  );

  const selectedItems = selectableItems.filter(
    (item) => selectedIds.includes(item.id)
  );

  const selectedCount = selectedItems.length;

  const allSelected =
    selectableItems.length > 0 &&
    selectedCount === selectableItems.length;

  // =========================
  // Batch action eligibility
  // =========================

  const canCheckoutSelected =
    selectedCount > 0 &&
    selectedItems.every((item) =>
      canCheckoutRentalItem(item, rental)
    );

  const canReturnSelected =
    selectedCount > 0 &&
    selectedItems.every((item) =>
      canReturnRentalItem(item, rental)
    );

  const canCancelSelected =
    selectedCount > 0 &&
    selectedItems.every((item) =>
      canCancelRentalItem(item, rental)
    );

  // =========================
  // Selection handlers
  // =========================

  function handleStatusChange(value) {
    setStatus(value);
    setSelectedIds([]);
  }

  function handleSelectItem(itemId) {
    setSelectedIds((previous) =>
      previous.includes(itemId)
        ? previous.filter((id) => id !== itemId)
        : [...previous, itemId]
    );
  }

  function handleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(
        selectableItems.map((item) => item.id)
      );
    }
  }

  // =========================
  // Render
  // =========================

  return (
    <section className="rental-details-panel">
      <div className="rental-details-section-heading">
        <div>
          <h2>Rental items</h2>

          <p>
            Manage equipment associated with this rental.
          </p>
        </div>

        <span className="rental-items-count">
          {rental.totalItems}{" "}
          {rental.totalItems === 1 ? "item" : "items"}
        </span>
      </div>

      <RentalItemFilters
        rental={rental}
        status={status}
        onStatusChange={handleStatusChange}
      />

      {/* Batch actions */}

      {rental.status === "Active" && selectedCount > 0 && (
        <div className="rental-batch-toolbar">
          <div className="rental-batch-selection">
            <span>{selectedCount} selected</span>

            {selectedCount > 0 && (
              <button
                type="button"
                className="rental-clear-selection"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </button>
            )}
          </div>

          <div className="rental-batch-actions">
            <button
              type="button"
              className="primary-button"
              disabled={
                disabled ||
                !canCheckoutSelected ||
                !onCheckout
              }
              onClick={() =>
                onCheckout?.(selectedItems)
              }
            >
              <LogOut size={17} aria-hidden="true" />
              Checkout
            </button>

            <button
              type="button"
              className="secondary-button"
              disabled={
                disabled ||
                !canReturnSelected ||
                !onReturn
              }
              onClick={() =>
                onReturn?.(selectedItems)
              }
            >
              <LogIn size={17} aria-hidden="true" />
              Return
            </button>

            <button
              type="button"
              className="secondary-button rental-cancel-action"
              disabled={
                disabled ||
                !canCancelSelected ||
                !onCancel
              }
              onClick={() =>
                onCancel?.(selectedItems)
              }
            >
              <XCircle size={17} aria-hidden="true" />
              Cancel Items
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No rental items found"
          description={
            status === "all"
              ? "There are no items in this rental."
              : `There are no ${status.toLowerCase()} items in this rental.`
          }
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table rental-items-table">
            <thead>
              <tr>
                {rental.status === "Active" && (
                  <th className="rental-selection-column">
                    <input
                      type="checkbox"
                      aria-label="Select all eligible rental items"
                      checked={allSelected}
                      ref={(element) => {
                        if (element) {
                          element.indeterminate =
                            selectedCount > 0 &&
                            !allSelected;
                        }
                      }}
                      disabled={
                        disabled ||
                        selectableItems.length === 0
                      }
                      onChange={handleSelectAll}
                    />
                  </th>
                )}

                <th>Equipment</th>
                <th>Rental Period</th>
                <th>Status</th>
                <th>Daily Rate</th>
                <th>Total Cost</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.map((item) => {
                const selectable =
                  isRentalItemSelectable(item, rental);

                const selected = selectedItems.some(
                  (selectedItem) =>
                    selectedItem.id === item.id
                );

                return (
                  <tr
                    key={item.id}
                    className={
                      selected
                        ? "rental-item-row-selected"
                        : ""
                    }
                  >
                    {/* Selection */}

                    {rental.status === "Active" && (
                      <td className="rental-selection-column">
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.assetTag}`}
                          checked={selected}
                          disabled={
                            disabled || !selectable
                          }
                          onChange={() =>
                            handleSelectItem(item.id)
                          }
                        />
                      </td>
                    )}

                    {/* Equipment identity */}

                    <td>
                      <div className="table-identity">
                        <div className="table-identity-icon">
                          <Package
                            size={20}
                            aria-hidden="true"
                          />
                        </div>

                        <div className="table-identity-info">
                          <Link
                            to={`/equipment/${item.equipmentId}`}
                            className="rental-equipment-link"
                          >
                            {item.equipmentName}
                          </Link>

                          <Link
                            to={`/equipment/${item.equipmentId}/units/${item.equipmentUnitId}`}
                            className="rental-asset-link"
                          >
                            {item.assetTag}
                          </Link>
                        </div>
                      </div>
                    </td>

                    {/* Rental dates */}

                    <td>
                      <div className="rental-item-period">
                        <span>
                          {formatRentalDate(item.startDate)}
                        </span>

                        <span>
                          to {formatRentalDate(item.dueDate)}
                        </span>

                        <small>
                          {item.cost?.scheduledDays ?? 0}{" "}
                          {item.cost?.scheduledDays === 1 ? "day" : "days"}
                        </small>
                      </div>
                    </td>

                    {/* Rental item status */}

                    <td>
                      <span
                        className={`status-badge with-dot ${item.displayStatus.toLowerCase()}`}
                      >
                        {item.displayStatus}
                      </span>
                    </td>

                    {/* Daily rate */}

                    <td className="rental-item-money">
                      {formatCurrency(item.dailyPrice)}
                    </td>

                    {/* Item total */}

                    <td className="rental-item-money">
                      <div className="rental-item-cost">
                        <strong>
                          {formatCurrency(
                            item.cost?.totalCost
                          )}
                        </strong>

                        {item.cost?.totalLateFee > 0 && (
                          <small className="rental-item-fee">
                            Includes late fees
                          </small>
                        )}

                        {item.cost?.damageFee > 0 && (
                          <small className="rental-item-fee">
                            Includes damage fees
                          </small>
                        )}
                      </div>
                    </td>

                    {/* Individual item actions */}

                    <td>
                      <RentalItemActions
                        item={item}
                        rental={rental}
                        disabled={disabled}
                        onViewDetails={onViewDetails}
                        onReschedule={onReschedule}
                        onReplace={onReplace}
                        onExtend={onExtend}
                      />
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