import {
  Users,
  UserCheck,
  ShieldCheck,
  UserX,
} from "lucide-react";

export default function StaffStatistics({ statistics }) {
  const cards = [
    {
      label: "Total staff",
      value: statistics.totalStaff,
      icon: Users,
      variant: "total",
    },
    {
      label: "Active accounts",
      value: statistics.activeAccounts,
      icon: UserCheck,
      variant: "borrowing",
    },
    {
      label: "Administrators",
      value: statistics.administrators,
      icon: ShieldCheck,
      variant: "reserved",
    },
    {
      label: "Inactive accounts",
      value: statistics.inactiveAccounts,
      icon: UserX,
      variant: "overdue",
    },
  ];

  return (
    <section
      className="stats-grid"
      aria-label="Staff statistics"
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