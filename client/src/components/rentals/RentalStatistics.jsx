import {
  ClipboardList,
  CalendarClock,
  Package,
  AlertTriangle,
} from "lucide-react";

export default function RentalStatistics({ statistics }) {
  const cards = [
    {
      label: "Active rentals",
      value: statistics.activeRentals,
      icon: ClipboardList,
      variant: "total",
    },
    {
      label: "Reserved items",
      value: statistics.reservedItems,
      icon: CalendarClock,
      variant: "reserved",
    },
    {
      label: "Borrowed items",
      value: statistics.borrowedItems,
      icon: Package,
      variant: "borrowing",
    },
    {
      label: "Overdue items",
      value: statistics.overdueItems,
      icon: AlertTriangle,
      variant: "overdue",
    },
  ];

  return (
    <section
      className="stats-grid"
      aria-label="Rental statistics"
    >
      {cards.map(({ label, value, icon: Icon, variant }) => (
        <div className="stat-card" key={label}>
          <div className="stat-header">
            <span>{label}</span>

            <div className={`stat-icon ${variant}`}>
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