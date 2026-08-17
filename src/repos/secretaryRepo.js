import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import {
  buySecretaryPatientPackage,
  emergencyBookSecretaryAppointment,
  fetchSecretaryAppointmentById,
  fetchSecretaryPatientAppointments,
  fetchSecretaryPatient,
  fetchSecretaryPatients,
  fetchSecretaryDoctors,
  fetchSecretaryDoctorAgenda,
  fetchSecretaryDoctorAvailableDays,
  fetchSecretaryDoctorAvailableSlots,
  loginAsPatientForSecretary,
  saveSecretaryPatient,
  fetchSecretaryAppointmentsToday,
  blockSecretaryDoctorSlot,
} from "../services/secretaryService";
import { normalizePatientPayload } from "../utils/patientUtils";

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

const fetchSecretaryPackages = async () => {
  const response = await api.get("/packages");

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

export const useSecretaryLoginMutation = () => {
  return useMutation({
    mutationFn: loginAsPatientForSecretary,
  });
};

export const useSecretaryPatientsQuery = (params) =>
  useQuery({
    queryKey: ["secretary", "patients", params],
    queryFn: () => fetchSecretaryPatients(params),
  });

export const useSecretaryDoctorsQuery = (params = {}) =>
  useQuery({
    queryKey: ["secretary", "doctors", params],
    queryFn: () => fetchSecretaryDoctors(params),
  });

export const useSecretaryDoctorAgendaQuery = (doctorId) =>
  useQuery({
    queryKey: ["secretary", "doctor-agenda", doctorId],
    queryFn: () => fetchSecretaryDoctorAgenda(doctorId),
    enabled: Boolean(doctorId),
  });

export const useSecretaryDoctorAvailableDaysQuery = (doctorId) =>
  useQuery({
    queryKey: ["secretary", "doctor-available-days", doctorId],
    queryFn: () => fetchSecretaryDoctorAvailableDays(doctorId),
    enabled: Boolean(doctorId),
  });

export const useSecretaryDoctorAvailableSlotsQuery = (doctorId, date) =>
  useQuery({
    queryKey: ["secretary", "doctor-available-slots", doctorId, date],
    queryFn: () => fetchSecretaryDoctorAvailableSlots({ doctorId, date }),
    enabled: Boolean(doctorId) && Boolean(date),
  });

export const useSecretaryPatientByIdQuery = (patientId) =>
  useQuery({
    queryKey: ["secretary", "patient", patientId],
    queryFn: async () => {
      const response = await fetchSecretaryPatient(patientId);
      return normalizePatientPayload(response);
    },
    enabled: Boolean(patientId),
  });

export const useSecretaryPatientAppointmentsQuery = (patientId, params) =>
  useQuery({
    queryKey: ["secretary", "patient", patientId, "appointments", params],
    queryFn: () => fetchSecretaryPatientAppointments(patientId, params),
    enabled: Boolean(patientId),
  });

export const useSecretaryAppointmentByIdQuery = (appointmentId) =>
  useQuery({
    queryKey: ["secretary", "appointment", appointmentId],
    queryFn: () => fetchSecretaryAppointmentById(appointmentId),
    enabled: Boolean(appointmentId),
  });

export const useSecretaryPackagesQuery = () =>
  useQuery({
    queryKey: ["secretary", "packages"],
    queryFn: fetchSecretaryPackages,
  });

export const useSecretaryAppointmentsTodayQuery = () =>
  useQuery({
    queryKey: ["secretary", "appointmentsToday"],
    queryFn: fetchSecretaryAppointmentsToday,
  });

export const useEmergencyBookSecretaryAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: emergencyBookSecretaryAppointment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secretary", "doctor-agenda"] });
      queryClient.invalidateQueries({ queryKey: ["secretary", "doctor-available-slots"] });
      queryClient.invalidateQueries({ queryKey: ["secretary", "appointmentsToday"] });
    },
  });
};

export const useBlockSecretaryDoctorSlotMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: blockSecretaryDoctorSlot,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secretary", "doctor-agenda"] });
      queryClient.invalidateQueries({ queryKey: ["secretary", "doctor-available-slots"] });
    },
  });
};

export const useSaveSecretaryPatientMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveSecretaryPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secretary", "patients"] });
      queryClient.invalidateQueries({ queryKey: ["secretary", "dashboard"] });
    },
  });
};

export const useSecretaryBuyPackageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: buySecretaryPatientPackage,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["secretary", "patient", variables.patientId] });
      queryClient.invalidateQueries({ queryKey: ["secretary", "patients"] });
      queryClient.invalidateQueries({ queryKey: ["patient", variables.patientId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "patients"] });
    },
  });
};

export const useSecretaryLoginAsPatientMutation = () => {
  return useMutation({
    mutationFn: loginAsPatientForSecretary,
  });
};
