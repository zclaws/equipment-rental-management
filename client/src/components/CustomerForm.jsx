import { useState } from "react";

function CustomerForm({ onCustomerCreated }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!firstName || !lastName || !email || !phone) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5065/api/Customers",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            firstName,
            lastName,
            email,
            phone
          })
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to create customer.");
      }

      const newCustomer = await response.json();

      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");

      onCustomerCreated(newCustomer);
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Create Customer</h3>

      <label>
        First name:
        <input
          type="text"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
        />
      </label>

      <br />

      <label>
        Last name:
        <input
          type="text"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
        />
      </label>

      <br />

      <label>
        Email:
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>

      <br />

      <label>
        Phone:
        <input
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </label>

      <br />

      <button type="submit">
        Create Customer
      </button>

      {error && <p>{error}</p>}
    </form>
  );
}

export default CustomerForm;