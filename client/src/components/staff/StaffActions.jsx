import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

import {
  EllipsisVertical,
  Pencil,
  ShieldCheck,
  KeyRound,
  Ban,
  CheckCircle,
} from "lucide-react";

function StaffActions({
  account,
  isCurrentUser,
  onSelectAction,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(null);

  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);

  // Calculate dropdown position.

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    const button = buttonRef.current;
    const dropdown = dropdownRef.current;

    if (!button || !dropdown) {
      return;
    }

    const buttonRect = button.getBoundingClientRect();
    const dropdownRect = dropdown.getBoundingClientRect();

    const gap = 8;
    const viewportPadding = 12;

    const spaceBelow =
      window.innerHeight - buttonRect.bottom;

    const spaceAbove = buttonRect.top;

    const openUpwards =
      spaceBelow < dropdownRect.height + gap &&
      spaceAbove > spaceBelow;

    let top = openUpwards
      ? buttonRect.top - dropdownRect.height - gap
      : buttonRect.bottom + gap;

    let left =
      buttonRect.right - dropdownRect.width;

    // Keep the dropdown within the viewport.

    top = Math.max(
      viewportPadding,
      Math.min(
        top,
        window.innerHeight -
          dropdownRect.height -
          viewportPadding
      )
    );

    left = Math.max(
      viewportPadding,
      Math.min(
        left,
        window.innerWidth -
          dropdownRect.width -
          viewportPadding
      )
    );

    setPosition({ top, left });
  }, [isOpen]);

  // Close on outside click, Escape, scroll or resize.

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleOutsideClick(event) {
      const clickedButton =
        buttonRef.current?.contains(event.target);

      const clickedDropdown =
        dropdownRef.current?.contains(event.target);

      if (!clickedButton && !clickedDropdown) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    function handleScroll(event) {
      if (
        dropdownRef.current?.contains(event.target)
      ) {
        return;
      }

      setIsOpen(false);
    }

    function handleResize() {
      setIsOpen(false);
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    window.addEventListener(
      "scroll",
      handleScroll,
      true
    );

    window.addEventListener(
      "resize",
      handleResize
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

      window.removeEventListener(
        "scroll",
        handleScroll,
        true
      );

      window.removeEventListener(
        "resize",
        handleResize
      );
    };
  }, [isOpen]);

  // Toggle dropdown.

  function handleToggle() {
    if (isOpen) {
      setIsOpen(false);
    } else {
      setPosition(null);
      setIsOpen(true);
    }
  }

  // Execute selected action.

  function handleSelect(action) {
    setIsOpen(false);
    onSelectAction(action);
  }

  return (
    <div className="action-menu">
      <button
        ref={buttonRef}
        type="button"
        className="action-menu-trigger"
        aria-label={`Actions for ${account.fullName}`}
        aria-expanded={isOpen}
        title="Staff actions"
        onClick={handleToggle}
      >
        <EllipsisVertical
          size={20}
          aria-hidden="true"
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="action-menu-dropdown action-menu-portal"
            style={{
              top: position?.top ?? 0,
              left: position?.left ?? 0,
              visibility: position
                ? "visible"
                : "hidden",
            }}
          >
            {/* Edit account information */}

            <button
              type="button"
              className="action-menu-item"
              onClick={() => handleSelect("edit")}
            >
              <Pencil
                size={17}
                aria-hidden="true"
              />

              Edit information
            </button>

            {!isCurrentUser && (
              <>
                {/* Change account role */}

                <button
                  type="button"
                  className="action-menu-item"
                  onClick={() =>
                    handleSelect("changeRole")
                  }
                >
                  <ShieldCheck
                    size={17}
                    aria-hidden="true"
                  />

                  Change role
                </button>

                {/* Reset password */}

                <button
                  type="button"
                  className="action-menu-item"
                  onClick={() =>
                    handleSelect("resetPassword")
                  }
                >
                  <KeyRound
                    size={17}
                    aria-hidden="true"
                  />

                  Reset password
                </button>

                <div className="action-menu-divider" />

                {/* Activate or deactivate account */}

                {account.isActive ? (
                  <button
                    type="button"
                    className="action-menu-item"
                    onClick={() =>
                      handleSelect("deactivate")
                    }
                  >
                    <Ban
                      size={17}
                      className="maintenance-icon"
                      aria-hidden="true"
                    />

                    Deactivate account
                  </button>
                ) : (
                  <button
                    type="button"
                    className="action-menu-item"
                    onClick={() =>
                      handleSelect("activate")
                    }
                  >
                    <CheckCircle
                      size={17}
                      className="available-icon"
                      aria-hidden="true"
                    />

                    Activate account
                  </button>
                )}
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export default StaffActions;