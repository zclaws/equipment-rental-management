const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export function formatCurrency(value) {
  if (value === null || value === undefined) return "—";

  return currencyFormatter.format(value);
}
