
import { useEffect, useRef } from "react";
import { Ban, UserCheck, Trash2, X } from "lucide-react";
import "../equipment/EquipmentForm.css";
import "./CustomerActionDialog.css";

const actionConfig = {
  restrict: {
    title: "Restrict customer?",
    description:
      "This customer will no longer be able to create new rentals. Their existing records and rental history will be preserved.",
    confirmLabel: "Restrict customer",
    submittingLabel: "Restricting...",
    icon: Ban,
  },

  reactivate: {
    title: "Reactivate customer?",
    description:
      "This customer will become eligible to create new rentals again.",
    confirmLabel: "Reactivate customer",
    submittingLabel: "Reactivating...",
    icon: UserCheck,
  },

  delete: {
    title: "Delete customer?",
    description:
      "This customer and their personal information will be permanently removed. This action cannot be undone.",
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
      className="equipment-form-dialog customer-action-dialog"
      onCancel={handleCancel}
      aria-labelledby="customer-action-title"
      aria-describedby="customer-action-description"
    >
      <div className="equipment-form">
        {/* Dialog header */}

        <div className="equipment-form-header">
          <div
            className={`customer-action-icon ${action}`}
          >
            <ActionIcon size={24} aria-hidden="true" />
          </div>

          <button
            type="button"
            className="equipment-form-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close confirmation dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Dialog content */}

        <div className="equipment-form-body">
          <div className="customer-action-description">
            <h2 id="customer-action-title">
              {config.title}
            </h2>

            <p id="customer-action-description">
              {config.description}
            </p>
          </div>

          <div className="customer-action-summary">
            <strong>{customer.fullName}</strong>

            <span>{customer.customerCode}</span>
          </div>

          {error && (
            <div
              className="equipment-form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Dialog actions */}

        <div className="equipment-form-footer">
          <button
            type="button"
            className="equipment-form-cancel"
            onClick={handleClose}
            disabled={submitting}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className={`equipment-form-submit customer-action-confirm ${action}`}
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
