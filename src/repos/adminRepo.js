import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import {
  approveVacation,
  createAdminVacation,
  declineVacation,
  dropVacation,
  fetchAdminVacations,
} from "../services/vacationService";

const invalidateAdminQueries = (queryClient, keys) => {
  keys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
};

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

const fetchAdminDoctors = async (params = {}) => {
  const response = await api.get("/admin/doctors", {
    params: {
      page: params.page,
      search: params.search || undefined,
      status: params.status || undefined,
      specialization: params.specialization || undefined,
      gender: params.gender || undefined,
      wallet_balance: params.wallet_balance || undefined,
      session_price: params.session_price || undefined,
    },
  });
  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminPatients = async (params = {}) => {
  const response = await api.get("/admin/patients", {
    params: {
      page: params.page,
      search: params.search || undefined,
      status: params.status || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminSecretaries = async (params = {}) => {
  const response = await api.get("/admin/secretaries", {
    params: {
      page: params.page,
      search: params.search || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminSecretaryById = async (id) => {
  const response = await api.get(`/admin/secretaries/${id}`);
  return response.data?.data ?? null;
};

const createSecretaryApi = async (payload) => {
  const response = await api.post("/admin/secretaries", payload);
  return response.data;
};

const updateSecretaryApi = async (payload) => {
  const response = await api.put(`/admin/secretaries/${payload.id}`, payload);
  return response.data;
};

const deleteSecretaryApi = async (id) => {
  const response = await api.delete(`/admin/secretaries/${id}`);
  return response.data;
};

const fetchAdminPackages = async (params = {}) => {
  const response = await api.get("/packages", {
    params: {
      page: params.page,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminAppointments = async (params = {}) => {
  const response = await api.get("/admin/appointments", {
    params: {
      page: params.page,
      limit: params.limit || params.perPage || 10,
      search: params.search || undefined,
      status: params.status || undefined,
      date: params.date || undefined,
      party_type: params.party_type || undefined,
      party_id: params.party_id || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminAppointmentById = async (id) => {
  const response = await api.get(`/appointments/${id}`);

  return response.data?.data ?? response.data ?? null;
};

const fetchAdminInvoices = async (params = {}) => {
  const response = await api.get('/admin/invoices', {
    params: {
      page: params.page,
      limit: params.limit || 10,
      patient_id: params.patient_id || undefined,
      search: params.search || undefined,
    },
  });

  return {
    data: response.data?.data?.invoices ?? [],
    meta: mapMeta(response.data?.data?.meta),
  };
};

const deleteAppointmentApi = async (id) => {
  const response = await api.delete(`/admin/appointments/${id}`);
  return response.data;
};

const fetchAdminSchedules = async (params = {}) => {
  const doctorId = params.doctorId && params.doctorId !== "all" ? params.doctorId : undefined;

  const response = await api.get("/admin/schedules", {
    params: {
      page: params.page,
      search: params.search || undefined,
      doctor_id: doctorId,
      status: params.status || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminDoctorAgenda = async (doctorId) => {
  const response = await api.get(`/admin/doctors/${doctorId}/agenda`);
  return response.data ?? {};
};

const fetchAdminDoctorReviews = async (doctorId, params = {}) => {
  const response = await api.get(`/admin/doctors/${doctorId}/reviews`, {
    params: {
      page: params.page,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

const fetchAdminDoctorSchedule = async (doctorId) => {
  const response = await api.get(`/admin/doctors/${doctorId}/schedules`);
  return response.data ?? {};
};

const saveAdminDoctorSchedule = async (doctorId, payload) => {
  const response = await api.put(`/admin/doctors/${doctorId}/schedules`, payload);
  return response.data ?? {};
};

const savePackageApi = async (payload) => {
  const response = payload.id
    ? await api.put(`/admin/packages/${payload.id}`, payload)
    : await api.post("/admin/packages", payload);

  return response.data;
};

const deletePackageApi = async (id) => {
  const response = await api.delete(`/admin/packages/${id}`);
  return response.data;
};

const saveDoctorApi = async (payload) => {
  const body = {
    first_name: payload.user?.first_name ?? payload.first_name,
    last_name: payload.user?.last_name ?? payload.last_name,
    email: payload.user?.email ?? payload.email,
    phone: payload.user?.phone ?? payload.phone,
    password: payload.user?.password ?? payload.password,
    specialization: payload.specialization,
    bio: payload.bio,
    education: payload.education,
    certification: payload.certification,
    years_of_experience: Number(payload.years_of_experience),
    session_price: Number(payload.session_price),
    license_number: payload.license_number,
    gender: payload.gender,
  };

  if (!body.password) {
    delete body.password;
  }

  const hasPhoto = Boolean(payload.photo);

  if (hasPhoto) {
    const formData = new FormData();

    Object.entries(body).forEach(([key, value]) => {
      if (typeof value !== "undefined" && value !== null) {
        formData.append(key, value);
      }
    });

    formData.append("photo", payload.photo);

    const response = payload.id
      ? await api.put(`/admin/doctors/${payload.id}`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        })
      : await api.post("/admin/doctors", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

    return response.data;
  }

  const response = payload.id
    ? await api.put(`/admin/doctors/${payload.id}`, body)
    : await api.post("/admin/doctors", body);

  return response.data;
};

const deleteDoctorApi = async (id) => {
  const response = await api.delete(`/admin/doctors/${id}`);
  return response.data;
};

const savePatientApi = async (payload) => {

const body = {
  first_name: payload.first_name,
  last_name: payload.last_name,
  email: payload.email,
  phone: payload.phone ?? payload.phone_number,
  password: payload.password,
  date_of_birth: payload.date_of_birth || null,
  city: payload.city,
  gender: payload.gender,
  emergency_contact_name: payload.emergency_contact_name,
  emergency_contact_phone: payload.emergency_contact_phone ?? payload.emergency_contact_phone_number,
  emergency_contact_relationship: payload.emergency_contact_relationship,
  emergency_contact_email: payload.emergency_contact_email,
  emergency_contact_city: payload.emergency_contact_city,
  blood_type: payload.blood_type,
  allergies: payload.allergies,
  chronic_diseases: payload.chronic_diseases ?? payload.chronic_condition,
  height: payload.height ? Number(payload.height) : null,
  weight: payload.weight ? Number(payload.weight) : null,
  smoking_status: payload.smoking.toLowerCase(),
  alcohol_status: payload.alcohol.toLowerCase(),
};

  if (!body.password) {
    delete body.password;
  }

  const response = payload.id
    ? await api.put(`/admin/patients/${payload.id}`, body)
    : await api.post("/admin/patients", body);

  return response.data;
};

const deletePatientApi = async (id) => {
  const response = await api.delete(`/admin/patients/${id}`);
  return response.data;
};

const fetchAdminOverview = async () => {
  const response = await api.get("/admin/overview");

  return response.data?.data ?? {};
};

export const useAdminOverview = () =>
  useQuery({
    queryKey: ["admin", "overview"],
    queryFn: fetchAdminOverview,
  });

export const useDoctorsQuery = (params) =>
  useQuery({
    queryKey: ["admin", "doctors", params],
    queryFn: () => fetchAdminDoctors(params),
    placeholderData: keepPreviousData,
  });

export const usePatientsQuery = (params) =>
  useQuery({
    queryKey: ["admin", "patients", params],
    queryFn: () => fetchAdminPatients(params),
  });

export const useSecretariesQuery = (params) =>
  useQuery({
    queryKey: ["admin", "secretaries", params],
    queryFn: () => fetchAdminSecretaries(params),
    placeholderData: keepPreviousData,
  });

export const useSecretaryByIdQuery = (id) =>
  useQuery({
    queryKey: ["admin", "secretary", id],
    queryFn: () => fetchAdminSecretaryById(id),
    enabled: Boolean(id),
  });

export const useAppointmentsQuery = (params) =>
  useQuery({
    queryKey: ["admin", "appointments", params],
    queryFn: () => fetchAdminAppointments(params),
  });

export const useAdminAppointmentByIdQuery = (appointmentId) =>
  useQuery({
    queryKey: ["admin", "appointment", appointmentId],
    queryFn: () => fetchAdminAppointmentById(appointmentId),
    enabled: Boolean(appointmentId),
  });

export const useSchedulesQuery = (params) =>
  useQuery({
    queryKey: ["admin", "schedules", params],
    queryFn: () => fetchAdminSchedules(params),
  });

export const useVacationsQuery = (params) =>
  useQuery({
    queryKey: ["admin", "vacations", params],
    queryFn: () => fetchAdminVacations(params),
  });

export const useAdminInvoicesQuery = (params) =>
  useQuery({
    queryKey: ["admin", "invoices", params],
    queryFn: () => fetchAdminInvoices(params),
    placeholderData: keepPreviousData,
  });

export const useAdminDoctorAgenda = (doctorId) =>
  useQuery({
    queryKey: ["admin", "doctor-agenda", doctorId],
    queryFn: () => fetchAdminDoctorAgenda(doctorId),
    enabled: Boolean(doctorId),
  });

export const useAdminDoctorReviews = (doctorId, params = {}) =>
  useQuery({
    queryKey: ["admin", "doctor-reviews", doctorId, params],
    queryFn: () => fetchAdminDoctorReviews(doctorId, params),
    enabled: Boolean(doctorId),
    placeholderData: keepPreviousData,
  });

export const useAdminDoctorScheduleQuery = (doctorId) =>
  useQuery({
    queryKey: ["admin", "doctor-schedule", doctorId],
    queryFn: () => fetchAdminDoctorSchedule(doctorId),
    enabled: Boolean(doctorId),
  });

export const usePackageQuery = (params) =>
  useQuery({
    queryKey: ["admin", "packages", params],
    queryFn: () => fetchAdminPackages(params),
    placeholderData: keepPreviousData,
  });

export const useSaveDoctorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveDoctorApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "doctors"], ["admin", "overview"]]),
  });
};

export const useDeleteDoctorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteDoctorApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "doctors"], ["admin", "overview"], ["admin", "appointments"], ["admin", "schedules"], ["admin", "vacations"]]),
  });
};

export const useSavePatientMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: savePatientApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "patients"], ["admin", "overview"]]),
  });
};

export const useDeletePatientMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePatientApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "patients"], ["admin", "overview"], ["admin", "appointments"]]),
  });
};

export const useCreateSecretaryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSecretaryApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "secretaries"], ["admin", "overview"]]),
  });
};

export const useUpdateSecretaryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateSecretaryApi,
    onSuccess: (_, variables) => {
      invalidateAdminQueries(queryClient, [["admin", "secretaries"], ["admin", "secretary", variables?.id], ["admin", "overview"]]);
    },
  });
};

export const useDeleteSecretaryMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteSecretaryApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "secretaries"], ["admin", "overview"]]),
  });
};

export const useSaveAdminDoctorScheduleMutation = (doctorId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => saveAdminDoctorSchedule(doctorId, payload),
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "doctor-schedule", doctorId], ["admin", "schedules"], ["admin", "overview"]]),
  });
};

export const useCreateVacationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAdminVacation,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "vacations"], ["admin", "overview"]]),
  });
};

export const useApproveVacationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: approveVacation,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "vacations"], ["admin", "overview"]]),
  });
};

export const useDeclineVacationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: declineVacation,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "vacations"], ["admin", "overview"]]),
  });
};

export const useDropVacationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: dropVacation,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "vacations"], ["admin", "overview"]]),
  });
};

export const useDeleteAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAppointmentApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "appointments"], ["admin", "overview"]]),
  });
};

export const useSavePackageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: savePackageApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "packages"], ["admin", "overview"]]),
  });
};

export const useDeletePackageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePackageApi,
    onSuccess: () => invalidateAdminQueries(queryClient, [["admin", "packages"], ["admin", "overview"]]),
  });
};
