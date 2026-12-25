import {
  getRentalActivity,
} from "../../utils/rentalUtils";

export default function RentalActivityBadge({ rental }) {
  const activity = getRentalActivity(rental);

  return (
    <span
      className={`status-badge with-dot ${
        activity.toLowerCase()
      }`}
    >
      {activity === "None" ? "—" : activity}
    </span>
  );
}