import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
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
import RentalsPage from "./pages/rentals/RentalsPage";
import CreateRentalPage from "./pages/rentals/CreateRentalPage";
import RentalDetailsPage from "./pages/rentals/RentalDetailsPage";
import LoginPage from "./pages/auth/LoginPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicRoute from "./components/auth/PublicRoute";
import AdminRoute from "./components/auth/AdminRoute";
import StaffPage from "./pages/staff/StaffPage";
import useAuth from "./hooks/useAuth";

import "./App.css";

function App() {
  const { isAuthenticated, loading } = useAuth();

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
        {!loading && isAuthenticated && <Navbar />}

        <Routes>
          {/* Public routes */}
          <Route element={<PublicRoute />}>
            <Route
              path="/login"
              element={<LoginPage />}
            />
          </Route>

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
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
              element={<RentalsPage />}
            />

            <Route
              path="/rentals/create"
              element={<CreateRentalPage />}
            />

            <Route
              path="/rentals/:id"
              element={<RentalDetailsPage />}
            />

            {/* Admin-only routes */}
            <Route element={<AdminRoute />}>
              <Route
                path="/staff"
                element={<StaffPage />}
              />
            </Route>
          </Route>

          {/* Unknown routes */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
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