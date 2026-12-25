import {
  isValidPaymentAmount,
} from "../../../utils/rentalUtils";

import {
  formatCurrency,
} from "../../../utils/formatCurrency";

export default function RentalMoneyAmountField({
  amount,
  maximumAmount,
  onAmountChange,
  disabled = false,
  label = "Payment amount",
  shortcutLabel = "Pay Full Balance",
}) {
  const isValid =
    isValidPaymentAmount(
      amount,
      maximumAmount
    );

  const showError =
    amount !== "" && !isValid;

  return (
    <div className="rental-dialog-field">
      <div className="rental-money-field-heading">
        <label htmlFor="rental-money-amount">
          {label} (CAD) *
        </label>

        <button
          type="button"
          className="rental-money-shortcut"
          disabled={
            disabled || maximumAmount <= 0
          }
          onClick={() =>
            onAmountChange(
              Number(maximumAmount).toFixed(2)
            )
          }
        >
          {shortcutLabel}
        </button>
      </div>

      <div
        className={`rental-money-input ${
          showError ? "invalid" : ""
        }`}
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
          disabled={disabled}
          aria-invalid={showError}
          onChange={(event) =>
            onAmountChange(event.target.value)
          }
        />

        <span>CAD</span>
      </div>

      {showError ? (
        <span className="rental-dialog-field-error">
          Enter an amount between $0.01 and{" "}
          {formatCurrency(maximumAmount)} with
          no more than two decimal places.
        </span>
      ) : (
        <span className="rental-money-field-hint">
          Maximum amount:{" "}
          {formatCurrency(maximumAmount)}
        </span>
      )}
    </div>
  );
}