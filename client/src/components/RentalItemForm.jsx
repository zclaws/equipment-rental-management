
import { useEffect, useState } from "react";

function RentalItemForm({
  rental,
  equipment,
  onRentalItemCreated,
  availabilityRefresh
}) {
  const [equipmentId, setEquipmentId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [availableQuantity, setAvailableQuantity] = useState(null);
  const [checkingAvailability, setCheckingAvailability] =
    useState(false);
  const [availabilityCheckFailed, setAvailabilityCheckFailed] =
    useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function checkAvailability() {
      setAvailableQuantity(null);
      setAvailabilityCheckFailed(false);
      setError("");

      if (!equipmentId || !startDate || !dueDate) {
        setCheckingAvailability(false);
        return;
      }

      if (startDate > dueDate) {
        setCheckingAvailability(false);
        return;
      }

      setCheckingAvailability(true);

      try {
        const response = await fetch(
          `http://localhost:5065/api/Equipment/${equipmentId}/availability?startDate=${startDate}&dueDate=${dueDate}`
        );

        if (!response.ok) {
          throw new Error(
            "Failed to check equipment availability."
          );
        }

        const data = await response.json();

        if (!cancelled) {
          if (
            typeof data.availableQuantity !== "number" ||
            !Number.isFinite(data.availableQuantity)
          ) {
            throw new Error(
              "The availability response was invalid."
            );
          }

          setAvailableQuantity(data.availableQuantity);
          setAvailabilityCheckFailed(false);
        }
      } catch (error) {
        if (!cancelled) {
          setAvailableQuantity(null);
          setAvailabilityCheckFailed(true);
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setCheckingAvailability(false);
        }
      }
    }

    checkAvailability();

    return () => {
      cancelled = true;
    };
  }, [
    equipmentId,
    startDate,
    dueDate,
    availabilityRefresh
  ]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    if (!rental) {
      setError(
        "Please select a customer with an active rental."
      );
      return;
    }

    if (!equipmentId || !startDate || !dueDate) {
      setError("Please fill in all fields.");
      return;
    }

    if (startDate > dueDate) {
      setError(
        "Start date must be before or equal to the due date."
      );
      return;
    }

    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
      setError("Quantity must be a whole number of at least 1.");
      return;
    }

    if (checkingAvailability) {
      setError(
        "Please wait for the availability check to finish."
      );
      return;
    }

    if (availabilityCheckFailed || availableQuantity === null) {
      setError(
        "Unable to confirm equipment availability. Please try again."
      );
      return;
    }

    if (Number(quantity) > availableQuantity) {
      setError(
        `Only ${availableQuantity} units are available for these dates.`
      );
      return;
    }

    try {
      setSubmitting(true);

      const selectedEquipment = equipment.find(
        (item) => item.id === Number(equipmentId)
      );

      if (!selectedEquipment) {
        throw new Error("Equipment not found.");
      }

      const response = await fetch(
        "http://localhost:5065/api/RentalItems",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            rentalId: rental.id,
            equipmentId: Number(equipmentId),
            quantity: Number(quantity),
            startDate,
            dueDate,
            dailyPrice: selectedEquipment.dailyPrice,
            status: "Active"
          })
        }
      );

      if (!response.ok) {
        const message = await response.text();

        throw new Error(
          message || "Failed to add equipment to rental."
        );
      }

      const newRentalItem = await response.json();

      setEquipmentId("");
      setQuantity(1);
      setStartDate("");
      setDueDate("");
      setAvailableQuantity(null);
      setAvailabilityCheckFailed(false);

      await onRentalItemCreated(newRentalItem);
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!rental) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>
        Add Equipment for {rental.customerName || "Customer"}
      </h3>

      <label>
        Equipment:
        <select
          value={equipmentId}
          onChange={(event) =>
            setEquipmentId(event.target.value)
          }
          disabled={submitting}
        >
          <option value="">Select equipment</option>

          {equipment.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} - ${item.dailyPrice}/day
            </option>
          ))}
        </select>
      </label>

      <br />

      <label>
        Quantity:
        <input
          type="number"
          min="1"
          step="1"
          max={
            availableQuantity !== null
              ? availableQuantity
              : undefined
          }
          value={quantity}
          onChange={(event) =>
            setQuantity(event.target.value)
          }
          disabled={submitting}
        />
      </label>

      <br />

      <label>
        Start date:
        <input
          type="date"
          value={startDate}
          onChange={(event) =>
            setStartDate(event.target.value)
          }
          disabled={submitting}
        />
      </label>

      <br />

      <label>
        Due date:
        <input
          type="date"
          value={dueDate}
          min={startDate || undefined}
          onChange={(event) =>
            setDueDate(event.target.value)
          }
          disabled={submitting}
        />
      </label>

      {checkingAvailability && (
        <p>Checking availability...</p>
      )}

      {!checkingAvailability &&
        availableQuantity !== null && (
          <p>
            Available for these dates:{" "}
            <strong>{availableQuantity}</strong>
          </p>
        )}

      {error && (
        <p role="alert" className="rental-item-error">
          {error}
        </p>
      )}

      <br />

      <button
        type="submit"
        disabled={submitting || checkingAvailability}
      >
        {submitting ? "Adding Equipment..." : "Add Equipment"}
      </button>
    </form>
  );
}

export default RentalItemForm;
