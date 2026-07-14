import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAppointmentById,
  getAdminDoctorAgenda,
  getDoctorDashboard,
  getDoctorProfile,
  getDoctorSummary,
  getDoctorPatientAppointments,
  getMyDoctorAgenda,
  cancelAppointmentAsDoctor,
  markAppointmentNoShow,
  storeConsultation,
} from "../services/doctorService";
import {
  createDoctorVacation,
  fetchDoctorVacations,
} from "../services/vacationService";

export const useDoctorDashboard = () => {
  return useQuery({
    queryKey: ["doctor-dashboard"],
    queryFn: getDoctorDashboard,
    refetchOnWindowFocus: false,
  });
};

export const useDoctorSummaryQuery = (search = "") => {
  return useQuery({
    queryKey: ["doctor-summary", search],
    queryFn: () => getDoctorSummary(search ? { search } : {}),
    refetchOnWindowFocus: false,
  });
};

export const useDoctorPatientAppointmentsQuery = (patientId, filters = {}) => {
  const { date = "", search = "", specialization = "" } = filters || {};

  const queryParams = {
    ...(date ? { date } : {}),
    ...(search ? { search } : {}),
    ...(specialization ? { specialization } : {}),
  };

  return useQuery({
    queryKey: ["doctor-summary", "patient-appointments", patientId, date, search, specialization],
    queryFn: () => getDoctorPatientAppointments(patientId, Object.keys(queryParams).length ? queryParams : {}),
    enabled: Boolean(patientId),
    refetchOnWindowFocus: false,
  });
};

export const useDoctorProfile = (doctorId) => {
  return useQuery({
    queryKey: ["doctor-profile", doctorId],
    queryFn: () => getDoctorProfile(doctorId),
    enabled: Boolean(doctorId),
    refetchOnWindowFocus: false,
  });
};

export const useMyDoctorAgenda = () => {
  return useQuery({
    queryKey: ["doctor-agenda", "me"],
    queryFn: getMyDoctorAgenda,
    refetchOnWindowFocus: false,
  });
};

export const useDoctorVacationsQuery = (params = {}) => {
  return useQuery({
    queryKey: ["doctor-vacations", params],
    queryFn: () => fetchDoctorVacations(params),
    refetchOnWindowFocus: false,
  });
};

export const useAdminDoctorAgenda = (doctorId) => {
  return useQuery({
    queryKey: ["doctor-agenda", "admin", doctorId],
    queryFn: () => getAdminDoctorAgenda(doctorId),
    enabled: Boolean(doctorId),
    refetchOnWindowFocus: false,
  });
};

export const useStoreDoctorVacationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createDoctorVacation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor-vacations"] });
      queryClient.invalidateQueries({ queryKey: ["vacation-constraints"] });
    },
  });
};

export const useAppointmentByIdQuery = (appointmentId) => {
  return useQuery({
    queryKey: ["appointment", appointmentId],
    queryFn: () => getAppointmentById(appointmentId),
    enabled: Boolean(appointmentId),
    refetchOnWindowFocus: false,
  });
};

export const useMarkAppointmentNoShowMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (appointmentId) => markAppointmentNoShow(appointmentId),
    onSuccess: (_, appointmentId) => {
      queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda", "me"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda"] });
    },
  });
};

export const useCancelAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (appointmentId) => cancelAppointmentAsDoctor(appointmentId),
    onSuccess: (_, appointmentId) => {
      queryClient.invalidateQueries({ queryKey: ["appointment", appointmentId] });
      queryClient.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda", "me"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda"] });
    },
  });
};

export const useStoreConsultationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ appointmentId, payload }) => storeConsultation(appointmentId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["appointment", variables.appointmentId] });
      queryClient.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda", "me"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda"] });
    },
  });
};
