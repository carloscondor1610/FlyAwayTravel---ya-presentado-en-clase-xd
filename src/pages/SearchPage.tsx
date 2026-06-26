import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getApiError } from "../api";

const BOOKINGS_STORAGE_KEY = "bookingIds";

type CurrentUser = {
  id: number;
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
};

type Flight = {
  id: number;
  airlineName: string;
  flightNumber: string;
  estDepartureTime: string;
  estArrivalTime: string;
  availableSeats: number;
};

type SearchResponse = {
  items: Flight[];
};

type NewIdResponse = {
  id: number;
};

type BookingDetail = {
  id: number;
  bookingDate: string;
  flightId: number;
  flightNumber: string;
  customerId: number;
  customerFirstName: string;
  customerLastName: string;
  estDepartureTime: string;
  estArrivalTime: string;
};

function getStoredBookingIds(): number[] {
  const saved = localStorage.getItem(BOOKINGS_STORAGE_KEY);

  if (!saved) return [];

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookingId(bookingId: number) {
  const currentIds = getStoredBookingIds();

  if (!currentIds.includes(bookingId)) {
    localStorage.setItem(
      BOOKINGS_STORAGE_KEY,
      JSON.stringify([...currentIds, bookingId])
    );
  }
}

export default function SearchPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState<CurrentUser | null>(null);

  const [flightNumber, setFlightNumber] = useState("");
  const [airlineName, setAirlineName] = useState("");
  const [departureFrom, setDepartureFrom] = useState("");
  const [departureTo, setDepartureTo] = useState("");

  const [flights, setFlights] = useState<Flight[]>([]);
  const [reservedFlightIds, setReservedFlightIds] = useState<number[]>([]);
  const [searched, setSearched] = useState(false);

  const [loadingUser, setLoadingUser] = useState(false);
  const [loadingFlights, setLoadingFlights] = useState(false);
  const [bookingFlightId, setBookingFlightId] = useState<number | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCurrentUser() {
      const token = localStorage.getItem("token");

      if (!token) return;

      try {
        setLoadingUser(true);
        const response = await api.get("/users/current");
        setUser(response.data);
      } catch {
        localStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoadingUser(false);
      }
    }

    loadCurrentUser();
  }, []);

  useEffect(() => {
    async function loadReservedFlights() {
      const token = localStorage.getItem("token");

      if (!token) return;

      const bookingIds = getStoredBookingIds();

      if (bookingIds.length === 0) {
        setReservedFlightIds([]);
        return;
      }

      try {
        const bookingDetails = await Promise.all(
          bookingIds.map((bookingId) =>
            api.get<BookingDetail>(`/flights/book/${bookingId}`)
          )
        );

        const flightIds = bookingDetails.map(
          (response) => response.data.flightId
        );

        setReservedFlightIds([...new Set(flightIds)]);
      } catch {
        setReservedFlightIds([]);
      }
    }

    loadReservedFlights();
  }, []);

  function toStartOfDayIso(value: string) {
    if (!value) return undefined;
    return new Date(`${value}T00:00:00`).toISOString();
  }

  function toEndOfDayIso(value: string) {
    if (!value) return undefined;
    return new Date(`${value}T23:59:59`).toISOString();
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString("es-PE", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  async function handleSearch() {
    setError("");
    setSearched(true);

    try {
      setLoadingFlights(true);

      const response = await api.get<SearchResponse>("/flights/search", {
        params: {
          flightNumber: flightNumber.trim() || undefined,
          airlineName: airlineName.trim() || undefined,
          estDepartureTimeFrom: toStartOfDayIso(departureFrom),
          estDepartureTimeTo: toEndOfDayIso(departureTo),
        },
      });

      setFlights(response.data.items);
    } catch (err) {
      setFlights([]);
      setError(getApiError(err));
    } finally {
      setLoadingFlights(false);
    }
  }

  function handleClear() {
    setFlightNumber("");
    setAirlineName("");
    setDepartureFrom("");
    setDepartureTo("");
    setFlights([]);
    setSearched(false);
    setError("");
  }

  async function handleBook(flight: Flight) {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (reservedFlightIds.includes(flight.id)) {
      setError("Ya tienes una reserva guardada para este vuelo.");
      return;
    }

    setError("");

    try {
      setBookingFlightId(flight.id);

      const response = await api.post<NewIdResponse>("/flights/book", {
        flightId: flight.id,
      });

      const bookingId = response.data.id;

      saveBookingId(bookingId);
      setReservedFlightIds((current) => [...current, flight.id]);

      navigate(`/bookings/${bookingId}`);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setBookingFlightId(null);
    }
  }

  const displayName =
    user?.firstName && user?.lastName
      ? `${user.firstName} ${user.lastName}`
      : user?.username || user?.email || "usuario";

  return (
    <main className="page page-wide">
      <section className="card card-wide">
        <div className="page-header">
          <h1>Búsqueda de vuelos</h1>

          {loadingUser && <p>Cargando usuario...</p>}

          {!loadingUser && user && (
            <p>
              Bienvenido, <strong>{displayName}</strong>
            </p>
          )}

          {!loadingUser && !user && (
            <p>
              Puedes buscar vuelos sin iniciar sesión.{" "}
              <Link to="/login">Inicia sesión</Link> para reservar.
            </p>
          )}
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Número de vuelo. Ej: LA101"
            value={flightNumber}
            onChange={(event) => setFlightNumber(event.target.value)}
          />

          <input
            type="text"
            placeholder="Aerolínea. Ej: LATAM Airlines"
            value={airlineName}
            onChange={(event) => setAirlineName(event.target.value)}
          />

          <input
            type="date"
            lang="es-PE"
            value={departureFrom}
            onChange={(event) => setDepartureFrom(event.target.value)}
          />

          <input
            type="date"
            lang="es-PE"
            value={departureTo}
            onChange={(event) => setDepartureTo(event.target.value)}
          />

          <button onClick={handleSearch} disabled={loadingFlights}>
            {loadingFlights ? "Buscando..." : "Buscar vuelos"}
          </button>

          <button onClick={handleClear} className="secondary-button">
            Limpiar
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {searched && !loadingFlights && flights.length === 0 && !error && (
          <p className="empty-message">
            No se encontraron vuelos con los filtros ingresados.
          </p>
        )}

        {flights.length > 0 && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Aerolínea</th>
                  <th>Salida</th>
                  <th>Llegada</th>
                  <th>Asientos</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {flights.map((flight) => {
                  const alreadyReserved = reservedFlightIds.includes(flight.id);

                  return (
                    <tr key={flight.id}>
                      <td>{flight.flightNumber}</td>
                      <td>{flight.airlineName}</td>
                      <td>{formatDate(flight.estDepartureTime)}</td>
                      <td>{formatDate(flight.estArrivalTime)}</td>
                      <td>{flight.availableSeats}</td>
                      <td>
                        <button
                          onClick={() => handleBook(flight)}
                          disabled={
                            bookingFlightId === flight.id ||
                            flight.availableSeats <= 0 ||
                            alreadyReserved
                          }
                        >
                          {alreadyReserved
                            ? "Ya reservado"
                            : bookingFlightId === flight.id
                            ? "Reservando..."
                            : "Reservar"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}