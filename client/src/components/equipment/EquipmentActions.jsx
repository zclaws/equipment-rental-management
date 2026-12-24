import { useEffect, useRef, useState } from "react";

import {
  EllipsisVertical,
  Ban,
  CheckCircle,
  Trash2
} from "lucide-react";

function EquipmentActions({ equipment, onSelectAction }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleOutsideClick(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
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

  function handleSelect(action) {
    setIsOpen(false);
    onSelectAction(action);
  }

  return (
    <div
      className="action-menu"
      ref={menuRef}
    >
      <button
        type="button"
        className="secondary-button"
        aria-label="Equipment actions"
        aria-expanded={isOpen}
        title="Equipment actions"
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <EllipsisVertical size={20} />
      </button>

      {isOpen && (
        <div className="action-menu-dropdown">
          {equipment.isActive ? (
            <button
              type="button"
              className="action-menu-item"
              onClick={() => handleSelect("deactivate")}
            >
              <Ban
                size={17}
                className="maintenance-icon"
              />
              Deactivate equipment
            </button>
          ) : (
            <button
              type="button"
              className="action-menu-item"
              onClick={() => handleSelect("reactivate")}
            >
              <CheckCircle
                size={17}
                className="available-icon"
              />
              Reactivate equipment
            </button>
          )}

          <div className="action-menu-divider" />

          <button
            type="button"
            className="action-menu-item danger"
            onClick={() => handleSelect("delete")}
          >
            <Trash2 size={17} />
            Delete equipment
          </button>
        </div>
      )}
    </div>
  );
}

export default EquipmentActions;