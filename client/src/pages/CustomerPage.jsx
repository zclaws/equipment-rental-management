import CustomerCard from "../components/CustomerCard";
import CustomerForm from "../components/CustomerForm";

function CustomerPage({ customers, onCustomerCreated }) {
  async function refreshCustomers() {
    try {
      const response = await fetch(
        "http://localhost:5065/api/Customers"
      );

      if (!response.ok) {
        throw new Error("Failed to refresh customers.");
      }

      const data = await response.json();

      return data;
    } catch (error) {
      alert(error.message);
      return null;
    }
  }

  async function handleCustomerUpdated() {
    const data = await refreshCustomers();

    if (data) {
      window.location.reload();
    }
  }

  async function handleCustomerDeleted() {
    const data = await refreshCustomers();

    if (data) {
      window.location.reload();
    }
  }

  return (
    <div>
      <h2>Customers</h2>

      <CustomerForm
        onCustomerCreated={onCustomerCreated}
      />

      {customers.map((customer) => (
        <CustomerCard
          key={customer.id}
          customer={customer}
          onCustomerUpdated={handleCustomerUpdated}
          onCustomerDeleted={handleCustomerDeleted}
        />
      ))}
    </div>
  );
}

export default CustomerPage;