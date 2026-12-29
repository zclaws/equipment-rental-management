import { CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import EmptyState from "../common/EmptyState";
import { formatDate } from "../../utils/formatDate";

function DashboardReservations({ reservations }) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>Upcoming reservations</h2>
        <p>Reserved equipment awaiting pickup</p>
      </div>

      {reservations.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No upcoming reservations"
          description="Outstanding reservations will appear here."
          compact
        />
      ) : (
        <div className="dashboard-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Pickup date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {reservations.map((item) => (
                <tr key={item.rentalItemId}>
                  <td>
                    <div className="dashboard-equipment-heading">
                      <span className="return-equipment">
                        {item.equipmentName}
                      </span>

                      <Link
                        to={`/rentals/${item.rentalId}`}
                        className="dashboard-rental-link"
                      >
                        {item.rentalReference}
                      </Link>
                    </div>

                    <div className="return-customer">
                      {item.customerName} · {item.assetTag}
                    </div>
                  </td>

                  <td className="dashboard-table-date">
                    {formatDate(item.startDate)}
                  </td>

                  <td>
                    <span
                      className={`reservation-status ${item.displayStatus
                        .toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {item.displayStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default DashboardReservations;
