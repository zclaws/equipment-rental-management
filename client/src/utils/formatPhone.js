export function formatPhone(value) {
  if (!value) return "—";

  const match = value.match(/^\+1(\d{3})(\d{3})(\d{4})$/);

  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  return value;
}
