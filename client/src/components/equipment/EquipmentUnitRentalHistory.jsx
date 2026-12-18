import { History, ArrowRight } from "lucide-react";

function EquipmentUnitRentalHistory({
  history,
  formatDate
}) {
  function renderCondition(condition) {
    if (!condition) {
      return "—";
    }

    return (
      <span
        className={`equipment-condition-badge ${condition.toLowerCase()}`}
      >
        {condition}
      </span>
    );
  }

  return (
    <section className="equipment-inventory equipment-rental-history">

      {/* Section header */}
      <div className="equipment-inventory-header">
        <div>
          <h2>Rental history</h2>

          <p>
            Previous rentals, cancellations and
            recorded equipment conditions.
          </p>
        </div>

        <span className="equipment-type-count">
          {history.length}{" "}
          {history.length === 1 ? "record" : "records"}
        </span>
      </div>

      {/* Empty state */}
      {history.length === 0 ? (
        <div className="equipment-empty">
          <History size={36} />

          <h3>No rental history</h3>

          <p>
            Returned and cancelled rentals will
            appear here.
          </p>
        </div>
      ) : (
        <div className="equipment-table-wrapper">
          <table className="equipment-table equipment-history-table">
            <thead>
              <tr>
                <th>Rental ID</th>
                <th>Customer</th>
                <th>Scheduled period</th>
                <th>Actual rental</th>
                <th>Status</th>
                <th>Condition</th>
                <th>Return notes</th>
              </tr>
            </thead>

            <tbody>
              {history.map((record) => (
                <tr key={record.id}>

                  <td>
                    <strong>#{record.rentalId}</strong>
                  </td>

                  <td>
                    {record.customerName}
                  </td>

                  {/* Scheduled dates */}
                  <td>
                    <div className="equipment-history-dates">
                      <span>
                        {formatDate(record.startDate)}
                      </span>

                      <span className="equipment-history-secondary">
                        to {formatDate(record.dueDate)}
                      </span>
                    </div>
                  </td>

                  {/* Actual checkout and return */}
                  <td>
                    {record.checkoutDate ? (
                      <div className="equipment-history-dates">
                        <span>
                          {formatDate(record.checkoutDate)}
                        </span>

                        <span className="equipment-history-secondary">
                          to {formatDate(record.returnDate)}
                        </span>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* Rental status */}
                  <td>
                    <span
                      className={`equipment-reservation-status ${record.status.toLowerCase()}`}
                    >
                      {record.status}
                    </span>
                  </td>

                  {/* Condition change */}
                  <td>
                    {record.checkoutCondition ||
                    record.returnCondition ? (
                      <div className="equipment-history-condition">
                        {renderCondition(
                          record.checkoutCondition
                        )}

                        <ArrowRight size={14} />

                        {renderCondition(
                          record.returnCondition
                        )}
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* Return notes */}
                  <td>
                    <span className="equipment-history-notes">
                      {record.returnNotes || "—"}
                    </span>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="equipment-inventory-footer">
        Showing {history.length} historical{" "}
        {history.length === 1 ? "record" : "records"}
      </div>

    </section>
  );
}

export default EquipmentUnitRentalHistory;