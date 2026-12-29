import {
  Banknote,
  CreditCard,
  ArrowLeftRight,
  Wallet,
} from "lucide-react";

import {
  RENTAL_PAYMENT_METHODS,
} from "../../../utils/rentalUtils";

function PaymentMethodIcon({ method }) {
  switch (method) {
    case "Cash":
      return <Banknote size={20} aria-hidden="true" />;

    case "DebitCard":
    case "CreditCard":
      return <CreditCard size={20} aria-hidden="true" />;

    case "ETransfer":
      return <ArrowLeftRight size={20} aria-hidden="true" />;

    default:
      return <Wallet size={20} aria-hidden="true" />;
  }
}

export default function RentalPaymentMethodField({
  method,
  onMethodChange,
  disabled = false,
  label = "Payment method",
}) {
  return (
    <fieldset
      className="rental-payment-method-field"
      disabled={disabled}
    >
      <legend>{label} *</legend>

      <div className="rental-payment-method-options">
        {RENTAL_PAYMENT_METHODS.map((option) => (
          <label
            key={option.value}
            className={`rental-payment-method-option ${method === option.value
                ? "selected"
                : ""
              }`}
          >
            <input
              type="radio"
              name="rental-payment-method"
              value={option.value}
              checked={method === option.value}
              required
              onChange={(event) =>
                onMethodChange(event.target.value)
              }
            />

            <PaymentMethodIcon
              method={option.value}
            />

            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}