import {
  Users,
  Package,
  CalendarClock,
  AlertTriangle,
} from "lucide-react";

export default function CustomerStatistics({ statistics }) {
  const cards = [
    {
      label: "Total customers",
      value: statistics.totalCustomers,
      icon: Users,
      variant: "total",
    },
    {
      label: "Currently borrowing",
      value: statistics.customersBorrowing,
      icon: Package,
      variant: "borrowing",
    },
    {
      label: "With reservations",
      value: statistics.customersWithReservations,
      icon: CalendarClock,
      variant: "reserved",
    },
    {
      label: "With overdue rentals",
      value: statistics.customersWithOverdueRentals,
      icon: AlertTriangle,
      variant: "overdue",
    },
  ];

  return (
    <section
      className="stats-grid"
      aria-label="Customer statistics"
    >
      {cards.map(({ label, value, icon: Icon, variant }) => (
        <div className="stat-card" key={label}>
          <div className="stat-header">
            <span>{label}</span>

            <div
              className={`stat-icon ${variant}`}
            >
              <Icon size={22} aria-hidden="true" />
            </div>
          </div>

          <span className="stat-number">
            {value ?? 0}
          </span>
        </div>
      ))}
    </section>
  );
}