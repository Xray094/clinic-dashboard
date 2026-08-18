import api from "./api";

export const getPatients = async () => {
  const response = await api.get("/patients");
  return response.data;
};

export const getPatientById = async (patientId) => {
  const response = await api.get(`/patients/${patientId}`);
  return response.data;
};

export const reschedulePatientAppointment = async ({ appointmentId, date, time }) => {
  const response = await api.patch(`/appointments/${appointmentId}/reschedule`, {
    date,
    time,
  });

  return response.data;
};
