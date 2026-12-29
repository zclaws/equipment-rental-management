import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
  Mountain,
  UserRound,
  LogOut,
  KeyRound,
  Moon,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import ChangePasswordDialog from "../auth/ChangePasswordDialog";

import "./Navbar.css";

function Navbar({ darkMode, onToggleTheme }) {
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();

  const [profileOpen, setProfileOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] =
    useState(false);

  const profileRef = useRef(null);
  const profileButtonRef = useRef(null);

  // =========================
  // Profile dropdown
  // =========================

  useEffect(() => {
    if (!profileOpen) {
      return;
    }

    function handleOutsideClick(event) {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [profileOpen]);

  // =========================
  // Account actions
  // =========================

  function handleLogout() {
    setProfileOpen(false);

    logout();

    navigate("/login", { replace: true });
  }

  function handleOpenChangePassword() {
    setProfileOpen(false);
    setShowChangePassword(true);
  }

  function handleCloseChangePassword() {
    setShowChangePassword(false);
    profileButtonRef.current?.focus();
  }

  function handlePasswordChanged() {
    setShowChangePassword(false);
    setProfileOpen(false);

    logout(
      "Password changed successfully. Please log in again using your new password.",
      "success"
    );

    navigate("/login", { replace: true });
  }

  // =========================
  // Render
  // =========================

  return (
    <>
      <nav className="navbar" aria-label="Main navigation">
        <div className="navbar-container">

          <Link to="/" className="navbar-brand">
            <div className="navbar-logo">
              <Mountain size={24} aria-hidden="true" />
            </div>

            <span>Outdoor Equipment Rental</span>
          </Link>

          <div className="navbar-links">
            <NavLink to="/equipment">
              Equipment
            </NavLink>

            <NavLink to="/customers">
              Customers
            </NavLink>

            <NavLink to="/rentals">
              Rentals
            </NavLink>

            {isAdmin && (
              <NavLink to="/staff" className="navbar-staff-link">
                Staff
              </NavLink>
            )}

            <div
              className="navbar-profile"
              ref={profileRef}
            >
              <button
                ref={profileButtonRef}
                type="button"
                className={`navbar-profile-button ${profileOpen ? "active" : ""
                  }`}
                aria-label="Account"
                aria-expanded={profileOpen}
                aria-controls={
                  profileOpen
                    ? "navbar-profile-dropdown"
                    : undefined
                }
                title="Account"
                onClick={() =>
                  setProfileOpen((current) => !current)
                }
              >
                <UserRound size={20} aria-hidden="true" />
              </button>

              {profileOpen && (
                <div
                  id="navbar-profile-dropdown"
                  className="navbar-profile-dropdown"
                >
                  <div className="navbar-profile-info">
                    <span className="navbar-profile-name">
                      {user?.fullName || user?.username}
                    </span>

                    <span className="navbar-profile-username">
                      @{user?.username}
                    </span>

                    <span className="navbar-profile-role">
                      {user?.role}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="navbar-account-action navbar-theme-action"
                    role="switch"
                    aria-checked={darkMode}
                    onClick={onToggleTheme}
                  >
                    <Moon size={17} aria-hidden="true" />

                    <span>Dark mode</span>

                    <span
                      className={`navbar-theme-switch ${darkMode ? "is-on" : ""
                        }`}
                      aria-hidden="true"
                    >
                      <span className="navbar-theme-thumb" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className="navbar-account-action"
                    onClick={handleOpenChangePassword}
                  >
                    <KeyRound size={17} aria-hidden="true" />
                    Change password
                  </button>

                  <button
                    type="button"
                    className="navbar-account-action navbar-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} aria-hidden="true" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </nav>

      {showChangePassword && (
        <ChangePasswordDialog
          onClose={handleCloseChangePassword}
          onSuccess={handlePasswordChanged}
        />
      )}
    </>
  );
}

export default Navbar;