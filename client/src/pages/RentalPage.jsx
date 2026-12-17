
import { useEffect, useState } from "react";
import RentalForm from "../components/RentalForm";
import RentalItemForm from "../components/RentalItemForm";
import "./RentalPage.css";

function RentalPage({ customers }) {
  const [rentals, setRentals] = useState([]);
  const [rentalItems, setRentalItems] = useState([]);
  const [selectedRentalId, setSelectedRentalId] = useState(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerSearchKey, setCustomerSearchKey] = useState(0);

  const [equipment, setEquipment] = useState([]);
  const [rentalTotals, setRentalTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [showAddEquipmentForm, setShowAddEquipmentForm] =
    useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [rentalsResponse, itemsResponse, equipmentResponse] =
          await Promise.all([
            fetch("http://localhost:5065/api/Rentals"),
            fetch("http://localhost:5065/api/RentalItems"),
            fetch("http://localhost:5065/api/Equipment"),
          ]);

        if (
          !rentalsResponse.ok ||
          !itemsResponse.ok ||
          !equipmentResponse.ok
        ) {
          throw new Error("Failed to load rental information.");
        }

        const [rentalsData, itemsData, equipmentData] =
          await Promise.all([
            rentalsResponse.json(),
            itemsResponse.json(),
            equipmentResponse.json(),
          ]);

        setRentals(rentalsData);
        setRentalItems(itemsData);
        setEquipment(equipmentData);

        await fetchRentalTotals(rentalsData);
      } catch (err) {
        setError(err.message || "Failed to load rental information.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  async function fetchRentalTotals(rentalsData) {
    const totals = {};

    await Promise.all(
      rentalsData.map(async (rental) => {
        try {
          const response = await fetch(
            `http://localhost:5065/api/Rentals/${rental.id}/total`
          );

          if (response.ok) {
            const data = await response.json();
            totals[rental.id] = data.totalCost;
          }
        } catch (err) {
          console.error(
            `Failed to load total for rental ${rental.id}:`,
            err
          );
        }
      })
    );

    setRentalTotals(totals);
  }

  async function handleRentalCreated() {
    const response = await fetch(
      "http://localhost:5065/api/Rentals"
    );

    if (!response.ok) {
      throw new Error("Failed to refresh rentals.");
    }

    const data = await response.json();

    setRentals(data);
    await fetchRentalTotals(data);
  }

  async function handleRentalItemCreated() {
    try {
      const [itemsResponse, equipmentResponse, rentalsResponse] =
        await Promise.all([
          fetch("http://localhost:5065/api/RentalItems"),
          fetch("http://localhost:5065/api/Equipment"),
          fetch("http://localhost:5065/api/Rentals"),
        ]);

      if (
        !itemsResponse.ok ||
        !equipmentResponse.ok ||
        !rentalsResponse.ok
      ) {
        throw new Error("Failed to refresh rental information.");
      }

      const [itemsData, equipmentData, rentalsData] =
        await Promise.all([
          itemsResponse.json(),
          equipmentResponse.json(),
          rentalsResponse.json(),
        ]);

      setRentalItems(itemsData);
      setEquipment(equipmentData);
      setRentals(rentalsData);

      await fetchRentalTotals(rentalsData);
      setAvailabilityRefresh((previous) => previous + 1);
    } catch (err) {
      setError(err.message || "Failed to refresh rental information.");
    }
  }

  async function handleRentalItemReturned() {
    try {
      const [rentalsResponse, itemsResponse, equipmentResponse] =
        await Promise.all([
          fetch("http://localhost:5065/api/Rentals"),
          fetch("http://localhost:5065/api/RentalItems"),
          fetch("http://localhost:5065/api/Equipment"),
        ]);

      if (
        !rentalsResponse.ok ||
        !itemsResponse.ok ||
        !equipmentResponse.ok
      ) {
        throw new Error("Failed to refresh rental information.");
      }

      const [rentalsData, itemsData, equipmentData] =
        await Promise.all([
          rentalsResponse.json(),
          itemsResponse.json(),
          equipmentResponse.json(),
        ]);

      setRentals(rentalsData);
      setRentalItems(itemsData);
      setEquipment(equipmentData);

      await fetchRentalTotals(rentalsData);
      setAvailabilityRefresh((previous) => previous + 1);
    } catch (err) {
      setError(err.message || "Failed to refresh rental information.");
    }
  }

  async function handleReturnItem(itemId) {
    try {
      setError("");

      const response = await fetch(
        `http://localhost:5065/api/RentalItems/${itemId}/return`,
        { method: "PUT" }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to return equipment.");
      }

      await handleRentalItemReturned();
    } catch (err) {
      setError(err.message || "Failed to return equipment.");
    }
  }

  async function handleDeleteEmptyRental(rental) {
    const confirmed = window.confirm(
      "Delete this rental? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5065/api/Rentals/${rental.id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Failed to delete rental.");
      }

      setRentals((current) =>
        current.filter((item) => item.id !== rental.id)
      );

      setRentalTotals((current) => {
        const updated = { ...current };
        delete updated[rental.id];
        return updated;
      });

      if (selectedRentalId === rental.id) {
        setSelectedRentalId(null);
        setShowAddEquipmentForm(false);
      }
    } catch (err) {
      setError(err.message || "Failed to delete rental.");
    }
  }

  function handleCustomerSelected(customer, rental) {
    setSelectedCustomerId(customer ? customer.id : null);
    setSelectedRentalId(rental ? rental.id : null);
    setShowAddEquipmentForm(false);
  }

  function handleSelectRental(rental) {
    setSelectedRentalId(rental.id);
  }

  function handleViewCustomerHistory(rental) {
    setSelectedCustomerId(rental.customerId);

    const activeRental = rentals.find(
      (item) =>
        item.customerId === rental.customerId &&
        item.status === "Active"
    );

    setSelectedRentalId(activeRental ? activeRental.id : null);
    setShowAddEquipmentForm(false);
  }

  function handleBackToActiveRentals() {
    setSelectedCustomerId(null);
    setSelectedRentalId(null);
    setShowAddEquipmentForm(false);
    setCustomerSearchKey((previousKey) => previousKey + 1);
  }

  if (loading) {
    return <p>Loading rentals...</p>;
  }

  if (error && rentals.length === 0) {
    return <p>{error}</p>;
  }

  const activeRentals = rentals.filter(
    (rental) => rental.status === "Active"
  );

  const selectedCustomer = customers.find(
    (customer) => customer.id === selectedCustomerId
  );

  const visibleRentals = (
    selectedCustomerId !== null
      ? rentals.filter(
        (rental) => rental.customerId === selectedCustomerId
      )
      : activeRentals
  ).sort((a, b) => {
    function getLatestStartDate(rental) {
      const dates = rentalItems
        .filter((item) => item.rentalId === rental.id)
        .map((item) => new Date(item.startDate).getTime())
        .filter((date) => !Number.isNaN(date));

      return dates.length > 0 ? Math.max(...dates) : 0;
    }

    return getLatestStartDate(b) - getLatestStartDate(a);
  });

  const selectedRental = rentals.find(
    (rental) =>
      rental.id === selectedRentalId &&
      rental.status === "Active"
  );

  return (
    <div className="rental-page">
      <h2>Rentals</h2>

      {/* Customer search */}
      <div className="rental-form-section">
        <RentalForm
          key={customerSearchKey}
          customers={customers}
          rentals={rentals}
          onRentalCreated={handleRentalCreated}
          onCustomerSelected={handleCustomerSelected}
        />
      </div>

      {error && (
        <p className="rental-error" role="alert">
          {error}
        </p>
      )}

      {/* Rental history and equipment controls */}
      <section className="rental-record">
        <h3>
          {selectedCustomer
            ? `Rental History — ${selectedCustomer.firstName} ${selectedCustomer.lastName}`
            : "Active Rentals"}
        </h3>

        {/* Customer contact information */}
        {selectedCustomer && (
          <div className="rental-customer-contact">
            <p>Email: {selectedCustomer.email}</p>
            <p>Phone: {selectedCustomer.phone}</p>
          </div>
        )}

        {selectedCustomer && (
          <button
            type="button"
            onClick={handleBackToActiveRentals}
          >
            Back to Active Rentals
          </button>
        )}

        {/* Add equipment controls */}
        <div className="rental-equipment-controls">
          {!showAddEquipmentForm ? (
            <button
              type="button"
              onClick={() => setShowAddEquipmentForm(true)}
            >
              + Add Equipment
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setShowAddEquipmentForm(false)}
              >
                Cancel
              </button>

              {!selectedRental ? (
                <p>
                  Please select a customer with an active rental
                  before adding equipment.
                </p>
              ) : (
                <RentalItemForm
                  rental={{
                    ...selectedRental,
                    customerName: selectedCustomer
                      ? `${selectedCustomer.firstName} ${selectedCustomer.lastName}`
                      : customers.find(
                        (customer) =>
                          customer.id === selectedRental.customerId
                      )
                        ? `${customers.find(
                          (customer) =>
                            customer.id === selectedRental.customerId
                        ).firstName} ${customers.find(
                          (customer) =>
                            customer.id === selectedRental.customerId
                        ).lastName}`
                        : selectedRental.customerName || "Customer",
                  }}
                  equipment={equipment}
                  onRentalItemCreated={handleRentalItemCreated}
                  availabilityRefresh={availabilityRefresh}
                />
              )}
            </>
          )}
        </div>

        <p className="rental-table-instruction">
          Click a rental row to select it for adding equipment.
          Double-click the customer name to view their rental history.
        </p>

        {/* Rental table */}
        {visibleRentals.length === 0 ? (
          <p>
            {selectedCustomer
              ? "This customer has no rental history."
              : "There are no active rentals."}
          </p>
        ) : (
          <div className="rental-table-wrapper">
            <table className="rental-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Equipment</th>
                  <th>Quantity</th>
                  <th>Start Date</th>
                  <th>Due Date</th>
                  <th>Daily Price</th>
                  <th>Item Total</th>
                  <th>Item Status</th>
                  <th>Rental Total</th>
                </tr>
              </thead>

              <tbody>
                {visibleRentals.map((rental) => {
                  const items = rentalItems.filter(
                    (item) => item.rentalId === rental.id
                  );

                  const customer = customers.find(
                    (item) => item.id === rental.customerId
                  );

                  const customerName = customer
                    ? `${customer.firstName} ${customer.lastName}`
                    : rental.customerName || "Unknown customer";

                  const rowClass =
                    selectedRentalId === rental.id
                      ? "selected-rental-row"
                      : "clickable-rental-row";

                  if (items.length === 0) {
                    return (
                      <tr
                        key={`rental-${rental.id}`}
                        className={rowClass}
                        onClick={() => handleSelectRental(rental)}
                        onDoubleClick={() => handleViewCustomerHistory(rental)}
                        title="Click to select; double-click to view customer history"
                      >

                        <td colSpan={7}>No equipment added</td>

                        <td>
                          {rentalTotals[rental.id] !== undefined
                            ? `$${Number(
                              rentalTotals[rental.id]
                            ).toFixed(2)}`
                            : "—"}

                          <button
                            type="button"
                            className="delete-rental-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleDeleteEmptyRental(rental);
                            }}
                          >
                            Delete Rental
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return items.map((item, index) => (
                    <tr
                      key={item.id}
                      className={rowClass}
                      onClick={() => handleSelectRental(rental)}
                      onDoubleClick={() => handleViewCustomerHistory(rental)}
                      title="Click to select; double-click to view customer history"
                    >
                      <td
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          handleViewCustomerHistory(rental);
                        }}
                        title={
                          index === 0
                            ? "Double-click to view rental history"
                            : undefined
                        }
                      >
                        {index === 0 ? customerName : ""}
                      </td>

                      <td>{item.equipmentName}</td>
                      <td>{item.quantity}</td>
                      <td>{item.startDate}</td>
                      <td>{item.dueDate}</td>
                      <td>
                        ${Number(item.dailyPrice).toFixed(2)}
                      </td>
                      <td>
                        ${Number(item.totalCost).toFixed(2)}
                      </td>

                      <td>
                        <span
                          className={`rental-status ${(item.status || "").toLowerCase()}`}
                        >
                          {item.status}
                        </span>

                        {item.status !== "Returned" && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleReturnItem(item.id);
                            }}
                          >
                            Return
                          </button>
                        )}
                      </td>

                      <td>
                        {index === 0 &&
                          rentalTotals[rental.id] !== undefined
                          ? `$${Number(
                            rentalTotals[rental.id]
                          ).toFixed(2)}`
                          : ""}
                      </td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default RentalPage;
