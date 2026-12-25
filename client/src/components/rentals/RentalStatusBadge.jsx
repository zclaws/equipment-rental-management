export default function RentalStatusBadge({ status }) {
  const variants = {
    Active: "active",
    Completed: "completed",
    Cancelled: "cancelled",
  };

  return (
    <span
      className={`status-badge with-dot ${
        variants[status] || "none"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}