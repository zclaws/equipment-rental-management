import {
  RENTAL_CANCELLATION_REASONS,
} from "../../../utils/rentalUtils";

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
      <div className="rental-dialog-field">
        <label htmlFor="cancellation-reason">
          Cancellation reason *
        </label>

        <select
          id="cancellation-reason"
          value={reason}
          required
          disabled={disabled}
          onChange={(event) =>
            onReasonChange(event.target.value)
          }
        >
          <option value="">
            Select a cancellation reason
          </option>

          {RENTAL_CANCELLATION_REASONS.map(
            (option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            )
          )}
        </select>
      </div>

      <div className="rental-dialog-field">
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

        <span className="rental-dialog-counter">
          {notes.length}/{MAX_NOTES_LENGTH}
        </span>

        {requiresNotes && !notes.trim() && (
          <span className="rental-dialog-field-error">
            Cancellation notes are required when
            selecting Other.
          </span>
        )}
      </div>
    </>
  );
}