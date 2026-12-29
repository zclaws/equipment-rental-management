import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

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

  const themeTransitionTimer = useRef(null);

  useLayoutEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    document.body.classList.toggle("light-mode", !darkMode);

    localStorage.setItem(
      "theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  useEffect(() => {
    return () => {
      clearTimeout(themeTransitionTimer.current);

      document.documentElement.classList.remove(
        "theme-transitioning"
      );
    };
  }, []);

  function handleToggleTheme() {
    clearTimeout(themeTransitionTimer.current);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!reducedMotion) {
      document.documentElement.classList.add(
        "theme-transitioning"
      );

      void document.documentElement.offsetWidth;

      themeTransitionTimer.current = setTimeout(() => {
        document.documentElement.classList.remove(
          "theme-transitioning"
        );
      }, 250);
    } else {
      document.documentElement.classList.remove(
        "theme-transitioning"
      );
    }

    setDarkMode((current) => !current);
  }

  return (
    <BrowserRouter>
      <div className="app">
        {!loading && isAuthenticated && (
          <Navbar
            darkMode={darkMode}
            onToggleTheme={handleToggleTheme}
          />
        )}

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

        {!loading && !isAuthenticated && (
          <footer className="app-footer">
            <button
              type="button"
              className="theme-toggle"
              onClick={handleToggleTheme}
              aria-label="Dark mode"
              aria-pressed={darkMode}
            >
              {darkMode ? (
                <>
                  <Moon size={17} aria-hidden="true" />
                  Dark mode
                </>
              ) : (
                <>
                  <Sun size={17} aria-hidden="true" />
                  Light mode
                </>
              )}
            </button>
          </footer>
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;