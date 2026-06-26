import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const token = localStorage.getItem("token");

  const hideNavbar =
    location.pathname === "/login" || location.pathname === "/register";

  if (hideNavbar) {
    return null;
  }

  function handleLogout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  return (
    <header className="app-navbar">
      <Link to="/search" className="brand-link">
        Fly Away Travel
      </Link>

      <nav className="navbar-links">
        <Link to="/search" className="nav-link">
          Buscar vuelos
        </Link>

        {token ? (
          <>
            <Link to="/my-bookings" className="nav-link">
              Mis reservas
            </Link>

            <button onClick={handleLogout} className="logout-button">
              Cerrar sesión
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">
              Login
            </Link>

            <Link to="/register" className="nav-link">
              Registro
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}