import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import { Moon, Sun } from "lucide-react";

import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import EquipmentPage from "./pages/EquipmentPage";
import CategoriesPage from "./pages/CategoriesPage";
import EquipmentDetailsPage from "./pages/EquipmentDetailsPage";
import EquipmentUnitDetailsPage from "./pages/EquipmentUnitDetailsPage";
import CustomerPage from "./pages/CustomerPage";
import RentalPage from "./pages/RentalPage";
import LoginPage from "./pages/LoginPage";
import "./App.css";

function App() {
  const [customers, setCustomers] = useState([]);

  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("theme");

    return savedTheme === "dark";
  });

  useEffect(() => {
    document.body.className = darkMode
      ? "dark-mode"
      : "light-mode";

    localStorage.setItem(
      "theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  useEffect(() => {
    async function fetchCustomers() {
      try {
        const response = await fetch(
          "http://localhost:5065/api/Customers"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch customers");
        }

        const data = await response.json();

        setCustomers(data);
      } catch (error) {
        console.error(error);
      }
    }

    fetchCustomers();
  }, []);

  function handleCustomerCreated(newCustomer) {
    setCustomers((currentCustomers) => [
      ...currentCustomers,
      newCustomer
    ]);
  }

  function handleCustomerUpdated(updatedCustomer) {
    setCustomers((currentCustomers) =>
      currentCustomers.map((customer) =>
        customer.id === updatedCustomer.id
          ? updatedCustomer
          : customer
      )
    );
  }

  function handleCustomerDeleted(customerId) {
    setCustomers((currentCustomers) =>
      currentCustomers.filter(
        (customer) => customer.id !== customerId
      )
    );
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />

        <Routes>
          <Route
            path="/"
            element={<Dashboard />}
          />

          <Route
            path="/equipment"
            element={<EquipmentPage />}
          />

          <Route
            path="/equipment/categories"
            element={<CategoriesPage />}
          />

          <Route
            path="/equipment/:id"
            element={<EquipmentDetailsPage />}
          />

          <Route
            path="/equipment/:id/units/:unitId"
            element={<EquipmentUnitDetailsPage />}
          />

          <Route
            path="/customers"
            element={
              <CustomerPage
                customers={customers}
                onCustomerCreated={handleCustomerCreated}
                onCustomerUpdated={handleCustomerUpdated}
                onCustomerDeleted={handleCustomerDeleted}
              />
            }
          />

          <Route
            path="/rentals"
            element={
              <RentalPage
                customers={customers}
              />
            }
          />

          <Route path="/login" element={<LoginPage />} />

        </Routes>

        <footer className="app-footer">
          <button
            className="theme-toggle"
            onClick={() => setDarkMode((current) => !current)}
          >
            {darkMode ? (
              <>
                <Sun size={17} />
                Light mode
              </>
            ) : (
              <>
                <Moon size={17} />
                Dark mode
              </>
            )}
          </button>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;