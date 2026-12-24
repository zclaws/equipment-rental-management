import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import { Moon, Sun } from "lucide-react";

import Navbar from "./components/layout/Navbar";
import Dashboard from "./pages/dashboard/Dashboard";
import EquipmentPage from "./pages/equipment/EquipmentPage";
import EquipmentDetailsPage from "./pages/equipment/EquipmentDetailsPage";
import EquipmentUnitDetailsPage from "./pages/equipment/EquipmentUnitDetailsPage";
import CategoriesPage from "./pages/categories/CategoriesPage";
import CustomersPage from "./pages/customers/CustomersPage";
import CustomerDetailsPage from "./pages/customers/CustomerDetailsPage";
import LoginPage from "./pages/auth/LoginPage";
import RentalPage from "./pages/RentalPage";

import { getCustomers } from "./services/customerApi";

import "./App.css";

// Temporary wrapper for the existing Rentals page.
function RentalPageWrapper() {
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function fetchCustomers() {
      try {
        const data = await getCustomers();

        if (!cancelled) {
          setCustomers(data);
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
        }
      }
    }

    fetchCustomers();

    return () => {
      cancelled = true;
    };
  }, []);

  return <RentalPage customers={customers} />;
}

function App() {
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
            element={<CustomersPage />}
          />

          <Route
            path="/customers/:id"
            element={<CustomerDetailsPage />}
          />

          <Route
            path="/rentals"
            element={<RentalPageWrapper />}
          />

          <Route
            path="/login"
            element={<LoginPage />}
          />
        </Routes>

        <footer className="app-footer">
          <button
            className="theme-toggle"
            onClick={() => setDarkMode((current) => !current)}
          >
            {darkMode ? (
              <>
                <Moon size={17} />
                Dark mode
              </>
            ) : (
              <>
                <Sun size={17} />
                Light mode
              </>
            )}
          </button>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;