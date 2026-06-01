import api from "./api";

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

const mapListResponse = (response) => ({
  data: response.data?.data ?? [],
  meta: mapMeta(response.data?.meta),
});

export const fetchVacationConstraints = async (doctorId) => {
  const response = await api.get(`/doctors/${doctorId}/vacation-constraints`);
  return response.data?.data?.attributes ?? {};
};

export const fetchDoctorVacations = async (params = {}) => {
  const response = await api.get("/doctor/vacations", {
    params: {
      page: params.page,
    },
  });

  return mapListResponse(response);
};

export const fetchAdminVacations = async (params = {}) => {
  const response = await api.get("/admin/vacations", {
    params: {
      page: params.page,
      search: params.search || undefined,
      status: params.status || undefined,
    },
  });

  return mapListResponse(response);
};

export const createDoctorVacation = async (payload) => {
  const response = await api.post("/doctor/vacations", payload);
  return response.data;
};

export const createAdminVacation = async (payload) => {
  const response = await api.post("/admin/vacations", payload);
  return response.data;
};

export const approveVacation = async (vacationId) => {
  const response = await api.patch(`/admin/vacations/${vacationId}/approve`);
  return response.data;
};

export const declineVacation = async (vacationId) => {
  const response = await api.patch(`/admin/vacations/${vacationId}/decline`);
  return response.data;
};

export const dropVacation = async (vacationId) => {
  const response = await api.patch(`/admin/vacations/${vacationId}/drop`);
  return response.data;
};