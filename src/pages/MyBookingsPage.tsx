import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getApiError } from "../api";

const BOOKINGS_STORAGE_KEY = "bookingIds";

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

type FlightDetail = {
  id: number;
  airlineName: string;
  flightNumber: string;
  estDepartureTime: string;
  estArrivalTime: string;
  availableSeats: number;
};

type BookingView = BookingDetail & {
  airlineName: string;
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

function removeDuplicatedFlights(bookings: BookingView[]): BookingView[] {
  const uniqueBookings = new Map<number, BookingView>();

  bookings.forEach((booking) => {
    if (!uniqueBookings.has(booking.flightId)) {
      uniqueBookings.set(booking.flightId, booking);
    }
  });

  return Array.from(uniqueBookings.values());
}

export default function MyBookingsPage() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBookings() {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const bookingIds = getStoredBookingIds();

      if (bookingIds.length === 0) {
        setBookings([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        const loadedBookings = await Promise.all(
          bookingIds.map(async (bookingId) => {
            const bookingResponse = await api.get<BookingDetail>(
              `/flights/book/${bookingId}`
            );

            const booking = bookingResponse.data;

            const flightResponse = await api.get<FlightDetail>(
              `/flights/${booking.flightId}`
            );

            return {
              ...booking,
              airlineName: flightResponse.data.airlineName,
            };
          })
        );

        const cleanBookings = removeDuplicatedFlights(loadedBookings);

        setBookings(cleanBookings);
      } catch (err) {
        setError(getApiError(err));
      } finally {
        setLoading(false);
      }
    }

    loadBookings();
  }, [navigate]);

  function formatDate(value: string) {
    return new Date(value).toLocaleString("es-PE", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  return (
    <main className="page page-wide">
      <section className="card card-wide">
        <div className="page-header">
          <h1>Mis reservas</h1>
          <p>Reservas guardadas en este navegador.</p>
        </div>

        {loading && <p>Cargando reservas...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && bookings.length === 0 && (
          <p className="empty-message">
            Todavía no tienes reservas guardadas.
          </p>
        )}

        {bookings.length > 0 && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID reserva</th>
                  <th>Número de vuelo</th>
                  <th>Aerolínea</th>
                  <th>Fecha de salida</th>
                  <th>Fecha de reserva</th>
                  <th>Detalle</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.id}</td>
                    <td>{booking.flightNumber}</td>
                    <td>{booking.airlineName}</td>
                    <td>{formatDate(booking.estDepartureTime)}</td>
                    <td>{formatDate(booking.bookingDate)}</td>
                    <td>
                      <Link to={`/bookings/${booking.id}`} className="nav-link">
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}