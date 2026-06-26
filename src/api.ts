import axios from "axios";

const api = axios.create({
  baseURL: "",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 401) {
      return "Debes iniciar sesión para realizar esta acción.";
    }

    if (status === 403) {
      return "No tienes permisos para realizar esta acción.";
    }

    if (typeof data === "string") {
      return data;
    }

    if (data?.detail) {
      return translateBackendError(data.detail);
    }

    if (data?.message) {
      return translateBackendError(data.message);
    }

    if (data?.error) {
      return translateBackendError(data.error);
    }

    if (data?.title) {
      return translateBackendError(data.title);
    }

    return "El backend rechazó la solicitud.";
  }

  return "Error inesperado.";
}

function translateBackendError(message: string): string {
  if (message.includes("past flight")) {
    return "No se puede reservar un vuelo pasado.";
  }

  if (message.includes("Overlapping flight")) {
    return "No puedes reservar este vuelo porque se cruza con otra reserva existente.";
  }

  if (message.includes("available seats")) {
    return "No hay asientos disponibles para este vuelo.";
  }

  if (message.includes("No value present")) {
    return "No se encontró el recurso solicitado en el backend.";
  }

  return message;
}
  export default api;