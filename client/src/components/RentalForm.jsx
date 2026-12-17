
import { useState } from "react";
import "./RentalForm.css";

function RentalForm({
  customers,
  rentals,
  onRentalCreated,
  onCustomerSelected
}) {
  const [searchText, setSearchText] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [error, setError] = useState("");

  const selectedCustomer = customers.find(
    (customer) => customer.id === Number(customerId)
  );



  const matchingCustomers = customers.filter((customer) => {
    const search = searchText.trim().toLowerCase();

    if (!search) return false;

    const fullName =
      `${customer.firstName} ${customer.lastName}`.toLowerCase();

    const email = (customer.email || "").toLowerCase();
    const phone = String(customer.phone || "");

    // Ignore spaces, hyphens, brackets, and other symbols in phone numbers.
    const normalizedPhone = phone.replace(/\D/g, "");
    const normalizedSearch = search.replace(/\D/g, "");

    return (
      fullName.includes(search) ||
      email.includes(search) ||
      (normalizedSearch.length > 0 &&
        normalizedPhone.includes(normalizedSearch))
    );
  });



  const activeRental = rentals.find(
    (rental) =>
      rental.customerId === Number(customerId) &&
      rental.status === "Active"
  );

  function handleSearchChange(event) {
    setSearchText(event.target.value);
    setCustomerId("");
    setShowSuggestions(true);
    setError("");
    onCustomerSelected(null, null);
  }

  function handleCustomerSelect(customer) {
    setCustomerId(String(customer.id));
    setSearchText(`${customer.firstName} ${customer.lastName}`);
    setShowSuggestions(false);
    setError("");

    const customerActiveRental = rentals.find(
      (rental) =>
        rental.customerId === customer.id &&
        rental.status === "Active"
    );

    onCustomerSelected(customer, customerActiveRental || null);
  }

  async function handleCreateRental() {
    setError("");

    if (!customerId) {
      setError("Please select a customer from the suggestions.");
      return;
    }

    if (activeRental) {
      onCustomerSelected(selectedCustomer, activeRental);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5065/api/Rentals",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            customerId: Number(customerId),
            status: "Active"
          })
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to create rental.");
      }

      const newRental = await response.json();

      await onRentalCreated();
      onCustomerSelected(selectedCustomer, newRental);
    } catch (error) {
      setError(error.message);
    }
  }

  function handleChangeCustomer() {
    setSearchText("");
    setCustomerId("");
    setShowSuggestions(false);
    setError("");
    onCustomerSelected(null, null);
  }

  return (
    <div className="customer-search-section">
      <h3>Find a Customer</h3>

      <div className="customer-search-wrapper">
        <input
          id="customer-search"
          type="text"
          className="customer-search-input"
          placeholder="Search by name, email or phone number..."
          value={searchText}
          autoComplete="off"
          onChange={handleSearchChange}
          onFocus={() => setShowSuggestions(true)}
        />

        {showSuggestions && searchText.trim() !== "" &&
          !selectedCustomer && (
            <div className="customer-suggestions">

              {matchingCustomers.map((customer) => {
                const search = searchText.trim().toLowerCase();
                const phone = String(customer.phone || "");
                const email = customer.email || "";

                const normalizedPhone = phone.replace(/\D/g, "");
                const normalizedSearch = search.replace(/\D/g, "");

                const isSearchingPhone =
                  normalizedSearch.length > 0 &&
                  normalizedPhone.includes(normalizedSearch) &&
                  !email.toLowerCase().includes(search);

                return (
                  <button
                    key={customer.id}
                    type="button"
                    className="customer-suggestion"
                    onClick={() => handleCustomerSelect(customer)}
                  >
                    <strong>
                      {customer.firstName} {customer.lastName}
                    </strong>
                    <span>
                      {isSearchingPhone ? phone : email}
                    </span>
                  </button>
                );
              })}

            </div>
          )}
      </div>


      {selectedCustomer && !activeRental && (
        <button type="button" onClick={handleCreateRental}>
          Create Rental
        </button>
      )}


      {error && <p className="customer-search-error">{error}</p>}
    </div>
  );
}

export default RentalForm;
