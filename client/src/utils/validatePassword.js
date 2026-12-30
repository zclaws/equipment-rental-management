export function validatePassword(password) {
  if (
    typeof password !== "string" ||
    !password.trim()
  ) {
    return "Password is required.";
  }

  if (
    password.length < 12 ||
    password.length > 128
  ) {
    return "Password must contain between 12 and 128 characters.";
  }

  if (!/\p{Lu}/u.test(password)) {
    return "Password must contain an uppercase letter.";
  }

  if (!/\p{Ll}/u.test(password)) {
    return "Password must contain a lowercase letter.";
  }

  if (!/\p{Nd}/u.test(password)) {
    return "Password must contain a number.";
  }

  if (!/[\p{P}\p{S}]/u.test(password)) {
    return "Password must contain a special character.";
  }

  return null;
}