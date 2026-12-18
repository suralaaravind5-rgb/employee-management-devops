import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "",
  headers: {
    "Content-Type": "application/json"
  },
  timeout: 15000
});

export const employeeApi = {
  getAll: () => api.get("/api/employees"),
  getById: (id) => api.get(`/api/employees/${id}`),
  create: (data) => api.post("/api/employees", data),
  update: (id, data) => api.put(`/api/employees/${id}`, data),
  delete: (id) => api.delete(`/api/employees/${id}`)
};

export const departmentApi = {
  getAll: () => api.get("/api/departments"),
  getById: (id) => api.get(`/api/departments/${id}`),
  create: (data) => api.post("/api/departments", data),
  update: (id, data) => api.put(`/api/departments/${id}`, data),
  delete: (id) => api.delete(`/api/departments/${id}`)
};

export default api;
