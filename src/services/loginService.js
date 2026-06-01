import api from "./api";

export const login = async (payload, { role = "doctor" } = {}) => {
  const endpoint = role === "admin" ? "/admin/login" : role === "secretary" ? "/secretary/login" : "/doctors/login";
  const response = await api.post(endpoint, payload);
  return response.data;
};
