import Select from "../../common/Select";
import { RENTAL_CANCELLATION_REASONS } from "../../../utils/rentalUtils";

const MAX_NOTES_LENGTH = 1000;

export default function RentalCancellationFields({
  reason,
  notes,
  onReasonChange,
  onNotesChange,
  disabled = false,
}) {
  const requiresNotes = reason === "Other";

  return (
    <>
      <div className="form-field">
        <label>Cancellation reason *</label>

        <Select
          aria-label="Cancellation reason"
          value={reason}
          options={RENTAL_CANCELLATION_REASONS}
          placeholder="Select a cancellation reason"
          disabled={disabled}
          onValueChange={onReasonChange}
        />
      </div>

      <div className="form-field">
        <label htmlFor="cancellation-notes">
          Cancellation notes{" "}
          {requiresNotes ? "*" : "(optional)"}
        </label>

        <textarea
          id="cancellation-notes"
          rows={3}
          value={notes}
          maxLength={MAX_NOTES_LENGTH}
          required={requiresNotes}
          disabled={disabled}
          placeholder={
            requiresNotes
              ? "Explain the reason for cancellation..."
              : "Enter additional cancellation details..."
          }
          onChange={(event) =>
            onNotesChange(event.target.value)
          }
        />

        <span className="form-character-count">
          {notes.length} / {MAX_NOTES_LENGTH}
        </span>

        {requiresNotes && !notes.trim() && (
          <span className="form-field-error">
            Cancellation notes are required when
            selecting Other.
          </span>
        )}
      </div>
    </>
  );
}