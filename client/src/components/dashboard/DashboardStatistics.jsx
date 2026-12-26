import {
  Package,
  Users,
  ShoppingBag,
  Clock,
} from "lucide-react";

function DashboardStatistics({ statistics }) {
  const cards = [
    {
      title: "Equipment units",
      value: statistics.totalEquipmentUnits,
      description: `${statistics.availableEquipmentUnits} available`,
      icon: Package,
    },
    {
      title: "Registered renters",
      value: statistics.totalCustomers,
      description: `${statistics.activeCustomers} active`,
      icon: Users,
    },
    {
      title: "Open rentals",
      value: statistics.activeRentals,
      description: `${statistics.dueTodayRentals} due today`,
      icon: ShoppingBag,
    },
    {
      title: "Overdue rentals",
      value: statistics.overdueRentals,
      description:
        statistics.overdueRentals > 0
          ? "Requires attention"
          : "No overdue rentals",
      icon: Clock,
      overdue: statistics.overdueRentals > 0,
    },
  ];

  return (
    <section
      className="dashboard-cards"
      aria-label="Dashboard statistics"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article
            key={card.title}
            className="dashboard-card"
          >
            <div className="dashboard-card-header">
              <h3>{card.title}</h3>

              <div
                className={`dashboard-card-icon${
                  card.overdue ? " overdue" : ""
                }`}
              >
                <Icon size={18} aria-hidden="true" />
              </div>
            </div>

            <div className="dashboard-card-number">
              {card.value}
            </div>

            <p className="dashboard-card-description">
              {card.description}
            </p>
          </article>
        );
      })}
    </section>
  );
}

export default DashboardStatistics;
