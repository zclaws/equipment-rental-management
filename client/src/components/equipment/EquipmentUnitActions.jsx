import { useEffect, useRef, useState } from "react";

import {
  EllipsisVertical,
  Wrench,
  CheckCircle,
  Archive
} from "lucide-react";

import "./EquipmentUnitActions.css";

function EquipmentUnitActions({
  unit,
  reservations = [],
  onSelectAction
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const isLocked =
    unit.status === "Rented" ||
    unit.status === "Retired";

  const requiresMaintenance =
    unit.condition === "Poor" ||
    unit.condition === "Damaged";

  const isEquipmentInactive =
    unit.equipmentIsActive === false;

  const hasOutstandingRentals =
    reservations.length > 0;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleOutsideClick(event) {
      if (!menuRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        menuRef.current?.querySelector("button")?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isOpen]);

  function handleSelect(status) {
    setIsOpen(false);
    onSelectAction(status);
  }

  return (
    <div
      className="equipment-unit-actions-menu"
      ref={menuRef}
    >
      <button
        type="button"
        className="equipment-secondary-button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Unit actions"
        aria-expanded={isOpen}
        disabled={isLocked}
        title={
          isLocked
            ? `${unit.status} units cannot change status`
            : "Unit actions"
        }
      >
        <EllipsisVertical size={20} />
      </button>

      {isOpen && !isLocked && (
        <div className="equipment-unit-actions-dropdown">

          {unit.status === "Available" && (
            <button
              type="button"
              className="equipment-unit-action"
              onClick={() => handleSelect("Maintenance")}
            >
              <Wrench
                size={17}
                className="maintenance-icon"
              />

              Send to maintenance
            </button>
          )}

          {unit.status === "Maintenance" && (
            <button
              type="button"
              className="equipment-unit-action"
              onClick={() => handleSelect("Available")}
              disabled={
                requiresMaintenance || isEquipmentInactive
              }
              title={
                isEquipmentInactive
                  ? "Reactivate the parent equipment first"
                  : requiresMaintenance
                    ? "Improve the unit condition first"
                    : "Make available"
              }
            >
              <CheckCircle
                size={17}
                className="available-icon"
              />

              Make available
            </button>
          )}

          <div className="equipment-unit-actions-divider" />

          <button
            type="button"
            className="equipment-unit-action danger"
            onClick={() => handleSelect("Retired")}
            disabled={hasOutstandingRentals}
            title={
              hasOutstandingRentals
                ? "Resolve outstanding rentals before retiring"
                : "Retire unit permanently"
            }
          >
            <Archive size={17} />

            Retire unit
          </button>
        </div>
      )}
    </div>
  );
}

export default EquipmentUnitActions;