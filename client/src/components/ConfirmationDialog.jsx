import { useEffect, useRef } from "react";
import { X, AlertTriangle } from "lucide-react";

import "./ConfirmationDialog.css";

function ConfirmationDialog({
  title,
  message,
  confirmLabel = "Confirm",
  variant = "default",
  submitting = false,
  error = "",
  onConfirm,
  onClose
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirmation-dialog"
      aria-labelledby="confirmation-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <div className="confirmation-content">
        <div className="confirmation-header">
          <div className={`confirmation-icon ${variant}`}>
            <AlertTriangle size={24} />
          </div>

          <button
            type="button"
            className="confirmation-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close confirmation"
          >
            <X size={20} />
          </button>
        </div>

        <h2 id="confirmation-title">{title}</h2>

        <p className="confirmation-message">
          {message}
        </p>

        {error && (
          <div
            className="confirmation-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="confirmation-actions">
          <button
            type="button"
            className="confirmation-cancel"
            onClick={handleClose}
            disabled={submitting}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className={`confirmation-submit ${variant}`}
            onClick={onConfirm}
            disabled={submitting}
          >
            {submitting ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default ConfirmationDialog;