import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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

export default function BookingPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBooking() {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      if (!bookingId) {
        setError("No se encontró el ID de la reserva.");
        setLoading(false);
        return;
      }

      try {
        const response = await api.get<BookingDetail>(
          `/flights/book/${bookingId}`
        );

        const bookingData = response.data;

        saveBookingId(bookingData.id);

        setBooking(bookingData);
      } catch (err) {
        setError(getApiError(err));
      } finally {
        setLoading(false);
      }
    }

    loadBooking();
  }, [bookingId, navigate]);

  function formatDate(value: string) {
    return new Date(value).toLocaleString("es-PE", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  return (
    <main className="page">
      <section className="card">
        <div className="page-header">
          <h1>Detalle de reserva</h1>
          <p>Información de la reserva seleccionada.</p>
        </div>

        {loading && <p>Cargando reserva...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && booking && (
          <div className="booking-detail">
            <p>
              <strong>ID de reserva:</strong> {booking.id}
            </p>

            <p>
              <strong>Vuelo:</strong> {booking.flightNumber}
            </p>

            <p>
              <strong>Cliente:</strong> {booking.customerFirstName}{" "}
              {booking.customerLastName}
            </p>

            <p>
              <strong>Salida:</strong> {formatDate(booking.estDepartureTime)}
            </p>

            <p>
              <strong>Llegada:</strong> {formatDate(booking.estArrivalTime)}
            </p>

            <p>
              <strong>Fecha de reserva:</strong>{" "}
              {formatDate(booking.bookingDate)}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}