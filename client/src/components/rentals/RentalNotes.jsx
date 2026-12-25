import { FileText, Pencil } from "lucide-react";

export default function RentalNotes({
  rental,
  disabled = false,
  onEdit,
}) {
  const canEdit = rental.status === "Active";

  return (
    <section className="rental-details-panel">
      <div className="rental-details-section-heading">
        <div>
          <h2>Rental notes</h2>

          <p>
            Additional information about this rental.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            className="secondary-button"
            disabled={disabled || !onEdit}
            onClick={onEdit}
          >
            <Pencil size={16} aria-hidden="true" />
            Edit Notes
          </button>
        )}
      </div>

      {rental.notes?.trim() ? (
        <div className="rental-notes-content">
          {rental.notes}
        </div>
      ) : (
        <div className="rental-notes-empty">
          <FileText size={20} aria-hidden="true" />
          <span>No notes have been added.</span>
        </div>
      )}
    </section>
  );
}