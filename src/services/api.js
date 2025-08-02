import axios from "axios";

const API_URL = "https://api-node-page-mina.onrender.com/api";

const axiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user && user.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const login = async (correo, password) => {
  return await axiosInstance.post("/auth/login", { correo, password });
};

export const register = async (nombre, correo, password) => {
  return await axiosInstance.post("/auth/register", {
    nombre,
    correo,
    password,
  });
};

export const checkSession = async () => {
  return await axiosInstance.get("/auth/check-session");
};

export const logout = async () => {
  return await axiosInstance.post("/auth/logout");
};

export const getUserData = async () => {
  return await axiosInstance.get("/auth/user");
};

export const updateUser = async (nombre, correo, password) => {
  return await axiosInstance.put("/auth/user", { nombre, correo, password });
};

export const getSensorData = async (
  fechaInicio,
  fechaFin,
  page = 1,
  limit = 800
) => {
  return await axiosInstance.get("/sensores", {
    params: {
      fechaInicio: fechaInicio ? `${fechaInicio}T00:00:00` : undefined,
      fechaFin: fechaFin ? `${fechaFin}T23:59:59` : undefined,
      page,
      limit,
    },
  });
};

export const getVitalSignsForGraph = async (page = 1, limit = 800) => {
  return await axiosInstance.get("/sensores/vitales", {
    params: { page, limit },
  });
};
