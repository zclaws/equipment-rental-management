import { useEffect, useRef } from "react";
import {
  Ban,
  UserCheck,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";
import "./CustomerActionDialog.css";

const actionConfig = {
  restrict: {
    title: "Restrict customer?",
    description:
      "This customer will no longer be able to create rentals, add rental items, check out equipment or modify existing reservations and rental periods. Returns, cancellations, payments and refunds will remain available.",
    confirmLabel: "Restrict customer",
    submittingLabel: "Restricting...",
    icon: Ban,
  },

  reactivate: {
    title: "Reactivate customer?",
    description:
      "This customer's account restriction will be removed. Rental operations will remain subject to eligibility requirements, including overdue equipment and outstanding completed rental balances.",
    confirmLabel: "Reactivate customer",
    submittingLabel: "Reactivating...",
    icon: UserCheck,
  },

  delete: {
    title: "Delete customer?",
    description:
      "This customer and their personal information will be permanently removed. Only customers without rental records can be deleted. This action cannot be undone.",
    confirmLabel: "Delete customer",
    submittingLabel: "Deleting...",
    icon: Trash2,
  },
};

function CustomerActionDialog({
  customer,
  action,
  submitting = false,
  error = "",
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);

  const config = actionConfig[action];
  const ActionIcon = config.icon;

  // Open the native dialog.

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Prevent closing while an action is in progress.

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  function handleConfirm() {
    if (!submitting) {
      onConfirm();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="form-dialog customer-action-dialog"
      onCancel={handleCancel}
      aria-labelledby="customer-action-title"
      aria-describedby="customer-action-description"
    >
      <div className="dialog-layout">
        {/* Dialog header */}

        <div className="dialog-header">
          <div
            className={`customer-action-icon ${action}`}
          >
            <ActionIcon size={24} aria-hidden="true" />
          </div>

          <button
            type="button"
            className="dialog-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close confirmation dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Dialog content */}

        <div className="dialog-body">
          <div className="customer-action-description">
            <h2 id="customer-action-title">
              {config.title}
            </h2>

            <p id="customer-action-description">
              {config.description}
            </p>
          </div>

          {action === "restrict" &&
            customer.hasActiveRental && (
              <div className="customer-action-warning">
                <AlertTriangle
                  size={18}
                  aria-hidden="true"
                />

                <div>
                  <strong>Customer has an open rental</strong>

                  <p>
                    Existing reservations and borrowed
                    equipment will be preserved.
                    Staff can still process returns,
                    cancellations, payments and refunds.
                  </p>
                </div>
              </div>
            )}

          {error && (
            <div
              className="form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Dialog actions */}

        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={handleClose}
            disabled={submitting}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className={`primary-button customer-action-confirm ${action}`}
            onClick={handleConfirm}
            disabled={submitting}
          >
            {submitting
              ? config.submittingLabel
              : config.confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default CustomerActionDialog;
