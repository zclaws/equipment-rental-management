import {
  getPaymentStatusLabel,
} from "../../utils/rentalUtils";

export default function PaymentStatusBadge({ status }) {
  const variants = {
    NotRequired: "not-required",
    Unpaid: "unpaid",
    PartiallyPaid: "partially-paid",
    Paid: "paid",
    Overpaid: "overpaid",
  };

  return (
    <span
      className={`status-badge with-dot ${
        variants[status] || "none"
      }`}
    >
      {getPaymentStatusLabel(status) || "Unknown"}
    </span>
  );
}