import { useState } from "react";
import "./CustomerCard.css";

function CustomerCard({ customer, onCustomerUpdated, onCustomerDeleted }) {
  const [editing, setEditing] = useState(false);

  const [firstName, setFirstName] = useState(customer.firstName);
  const [lastName, setLastName] = useState(customer.lastName);
  const [email, setEmail] = useState(customer.email);
  const [phone, setPhone] = useState(customer.phone);

  const [error, setError] = useState("");

  function handleEdit() {
    setError("");
    setEditing(true);
  }

  function handleCancel() {
    setFirstName(customer.firstName);
    setLastName(customer.lastName);
    setEmail(customer.email);
    setPhone(customer.phone);
    setError("");
    setEditing(false);
  }

  async function handleSave(event) {
    event.preventDefault();

    setError("");

    if (!firstName || !lastName || !email || !phone) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5065/api/Customers/${customer.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            id: customer.id,
            firstName,
            lastName,
            email,
            phone
          })
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || "Failed to update customer."
        );
      }

      setEditing(false);

      onCustomerUpdated();
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete ${customer.firstName} ${customer.lastName}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5065/api/Customers/${customer.id}`,
        {
          method: "DELETE"
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || "Failed to delete customer."
        );
      }

      onCustomerDeleted();
    } catch (error) {
      setError(error.message);
    }
  }

  if (editing) {
    return (
      <div className="customer-card">
        <form onSubmit={handleSave}>
          <h3>Edit Customer</h3>

          <label>
            First name:
            <input
              type="text"
              value={firstName}
              onChange={(event) =>
                setFirstName(event.target.value)
              }
            />
          </label>

          <br />

          <label>
            Last name:
            <input
              type="text"
              value={lastName}
              onChange={(event) =>
                setLastName(event.target.value)
              }
            />
          </label>

          <br />

          <label>
            Email:
            <input
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
            />
          </label>

          <br />

          <label>
            Phone:
            <input
              type="tel"
              value={phone}
              onChange={(event) =>
                setPhone(event.target.value)
              }
            />
          </label>

          <br />

          <button type="submit">
            Save
          </button>

          <button
            type="button"
            onClick={handleCancel}
          >
            Cancel
          </button>

          {error && <p>{error}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="customer-card">
      <h3>
        {customer.firstName} {customer.lastName}
      </h3>

      <p>Email: {customer.email}</p>

      <p>Phone: {customer.phone}</p>

      <button onClick={handleEdit}>
        Edit
      </button>

      <button onClick={handleDelete}>
        Delete
      </button>

      {error && <p>{error}</p>}
    </div>
  );
}

export default CustomerCard;