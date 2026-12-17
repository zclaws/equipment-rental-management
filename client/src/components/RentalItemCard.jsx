import "./RentalItemCard.css";

function RentalItemCard({ item, onReturned }) {
  async function handleReturn() {
    try {
      const response = await fetch(
        `http://localhost:5065/api/RentalItems/${item.id}/return`,
        {
          method: "PUT"
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(
          message || "Failed to return equipment."
        );
      }

      onReturned();
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div className="rental-item-card">
      <h4>{item.equipmentName}</h4>

      <p>
        Quantity: <strong>{item.quantity}</strong>
      </p>

      <p>
        {item.startDate} → {item.dueDate}
      </p>

      <p>${item.dailyPrice} / day per unit</p>

      <p>
        Status:{" "}
        <strong className={`rental-status ${item.status.toLowerCase()}`}>
          {item.status}
        </strong>
      </p>

      <p>
        Total: <strong>${item.totalCost}</strong>
      </p>

      {item.status !== "Returned" && (
        <button onClick={handleReturn}>
          Return Equipment
        </button>
      )}
    </div>
  );
}

export default RentalItemCard;