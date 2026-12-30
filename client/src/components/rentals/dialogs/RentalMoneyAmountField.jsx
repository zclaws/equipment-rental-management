import {
  isValidPaymentAmount,
  isValidMoneyAmount,
} from "../../../utils/rentalUtils";
import { formatCurrency } from "../../../utils/formatCurrency";

export default function RentalMoneyAmountField({
  amount,
  maximumAmount,
  onAmountChange,
  disabled = false,
  label = "Payment amount",
  shortcutLabel = "Pay full balance",
}) {
  const validMaximum =
    isValidMoneyAmount(maximumAmount);

  const hasAvailableAmount =
    validMaximum && maximumAmount > 0;

  const isValid =
    isValidPaymentAmount(amount, maximumAmount);

  const showError =
    hasAvailableAmount && amount !== "" && !isValid;

  const fieldDisabled =
    disabled || !hasAvailableAmount;

  function handleMaximumAmount() {
    if (fieldDisabled) {
      return;
    }

    onAmountChange(maximumAmount.toFixed(2));
  }

  return (
    <div className="form-field">
      <div className="rental-money-field-heading">
        <label htmlFor="rental-money-amount">
          {label} *
        </label>

        <button
          type="button"
          className="rental-money-shortcut"
          disabled={fieldDisabled}
          onClick={handleMaximumAmount}
        >
          {shortcutLabel}
        </button>
      </div>

      <div
        className={`rental-money-input ${showError ? "invalid" : ""}`}
      >
        <span>$</span>

        <input
          id="rental-money-amount"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          placeholder="0.00"
          required
          disabled={fieldDisabled}
          aria-invalid={showError}
          aria-describedby="rental-money-amount-hint"
          onChange={(event) =>
            onAmountChange(event.target.value)
          }
        />

        <span>CAD</span>
      </div>

      {showError ? (
        <span
          id="rental-money-amount-hint"
          className="form-field-error"
        >
          Enter an amount between $0.01 and{" "}
          {formatCurrency(maximumAmount)} with no more
          than two decimal places.
        </span>
      ) : (
        <span
          id="rental-money-amount-hint"
          className="form-hint"
        >
          {!validMaximum
            ? "Maximum amount is unavailable."
            : !hasAvailableAmount
              ? "No amount is currently available."
              : `Maximum amount: ${formatCurrency(maximumAmount)}`}
        </span>
      )}
    </div>
  );
}