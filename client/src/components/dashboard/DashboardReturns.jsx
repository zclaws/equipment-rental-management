import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import EmptyState from "../common/EmptyState";
import { formatDate } from "../../utils/formatDate";

function DashboardReturns({ returns }) {
  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>Upcoming returns</h2>
        <p>Equipment requiring return</p>
      </div>

      {returns.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No upcoming returns"
          description="Borrowed equipment will appear here."
          compact
        />
      ) : (
        <div className="dashboard-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Due date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {returns.map((item) => (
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
                    {formatDate(item.dueDate)}
                  </td>

                  <td>
                    <span
                      className={`return-status ${item.displayStatus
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

export default DashboardReturns;
