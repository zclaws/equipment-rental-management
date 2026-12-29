import { useEffect, useRef, useState } from "react";
import { X, Save, LoaderCircle } from "lucide-react";

import { updateRentalNotes } from "../../../services/rentalApi";

import "./RentalDialogs.css";

export default function EditRentalNotesDialog({
  rental,
  onClose,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [notes, setNotes] = useState(
    rental.notes ?? ""
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const hasChanges =
    notes.trim() !== (rental.notes ?? "").trim();

  const canSubmit =
    hasChanges &&
    notes.length <= 2000 &&
    rental.status === "Active" &&
    !submitting;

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

  function handleClose() {
    if (!submittingRef.current) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setError("");

    try {
      await updateRentalNotes(
        rental.id,
        notes.trim() || null
      );
    } catch (err) {
      setError(
        err.message || "Failed to update rental notes."
      );

      submittingRef.current = false;
      setSubmitting(false);
      return;
    }

    submittingRef.current = false;
    setSubmitting(false);

    onSuccess();
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="edit-rental-notes-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form
        className="dialog-layout"
        onSubmit={handleSubmit}
        aria-busy={submitting}
      >
        {/* Header */}

        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              RENTALS
            </span>

            <h2 id="edit-rental-notes-title">
              Edit rental notes
            </h2>

            <p>Update the notes associated with this rental.</p>
          </div>

          <button
            type="button"
            className="dialog-close"
            aria-label="Close dialog"
            disabled={submitting}
            onClick={handleClose}
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}

        <div className="dialog-body">
          <div className="form-field">
            <label htmlFor="rental-notes">
              Notes
            </label>

            <textarea
              id="rental-notes"
              value={notes}
              maxLength={2000}
              rows={6}
              disabled={submitting}
              placeholder="Enter additional rental information..."
              onChange={(event) => {
                setNotes(event.target.value);
                setError("");
              }}
            />

            <span className="form-character-count">
              {notes.length} / 2000
            </span>
          </div>

          {error && (
            <div
              className="form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            disabled={submitting}
            onClick={handleClose}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={!canSubmit}
          >
            {submitting ? (
              <LoaderCircle
                size={17}
                className="is-spinning"
                aria-hidden="true"
              />
            ) : (
              <Save size={17} aria-hidden="true" />
            )}

            {submitting ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}