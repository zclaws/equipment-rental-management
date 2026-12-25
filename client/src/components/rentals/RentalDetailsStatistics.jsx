import {
  CalendarClock,
  CalendarX,
  Package,
  AlertTriangle,
  PackageCheck,
  XCircle,
} from "lucide-react";

export default function RentalDetailsStatistics({ rental }) {
  const statistics = [
    {
      label: "Reserved",
      value: rental.reservedItems,
      icon: CalendarClock,
      variant: "reserved",
    },
    {
      label: "Expired",
      value: rental.expiredItems,
      icon: CalendarX,
      variant: "expired",
    },
    {
      label: "Borrowed",
      value: rental.borrowedItems,
      icon: Package,
      variant: "borrowing",
    },
    {
      label: "Overdue",
      value: rental.overdueItems,
      icon: AlertTriangle,
      variant: "overdue",
    },
    {
      label: "Returned",
      value: rental.returnedItems,
      icon: PackageCheck,
      variant: "returned",
    },
    {
      label: "Cancelled",
      value: rental.cancelledItems,
      icon: XCircle,
      variant: "cancelled",
    },
  ];

  return (
    <section
      className="stats-grid rental-details-stats"
      aria-label="Rental item statistics"
    >
      {statistics.map((stat) => {
        const Icon = stat.icon;

        return (
          <div className="stat-card" key={stat.label}>
            <div className="stat-header">
              <span>{stat.label}</span>

              <div className={`stat-icon ${stat.variant}`}>
                <Icon size={20} aria-hidden="true" />
              </div>
            </div>

            <div className="stat-number">
              {stat.value ?? 0}
            </div>
          </div>
        );
      })}
    </section>
  );
}