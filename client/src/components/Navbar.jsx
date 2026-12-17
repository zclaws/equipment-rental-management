import { Link, NavLink } from "react-router-dom";
import { Mountain, UserRound } from "lucide-react";
import "./Navbar.css";

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-container">

        <Link to="/" className="navbar-brand">
          <div className="navbar-logo">
            <Mountain size={24} />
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

          <NavLink to="/login" className="navbar-login">
            <UserRound size={17} />
            Login
          </NavLink>
        </div>

      </div>
    </nav>
  );
}

export default Navbar;