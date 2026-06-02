import api from "./api";

export const getDoctorDashboard = async () => {
	const response = await api.get("/doctors/dashboard");
	return response.data;
};

export const getDoctorSummary = async (params = {}) => {
	const response = await api.get("/doctors/summary", { params });
	return response.data;
};

export const getDoctorPatientAppointments = async (patientId, params = {}) => {
	const response = await api.get(`/doctors/summary/patients/${patientId}/appointments`, { params });
	return response.data;
};

export const getMyDoctorAgenda = async () => {
	const response = await api.get("/doctor/agenda");
	return response.data;
};

export const getAdminDoctorAgenda = async (doctorId) => {
	const response = await api.get(`/admin/doctors/${doctorId}/agenda`);
	return response.data;
};

export const getDoctorProfile = async (doctorId) => {
	const response = await api.get(`/doctors/${doctorId}`);
	return response.data;
};

export const getAppointmentById = async (appointmentId) => {
	const response = await api.get(`/appointments/${appointmentId}`);
	return response.data;
};

export const markAppointmentNoShow = async (appointmentId) => {
	const response = await api.patch(`/appointments/${appointmentId}/no-show`);
	return response.data;
};

export const cancelAppointmentAsDoctor = async (appointmentId) => {
	const response = await api.patch(`/appointments/${appointmentId}/cancel`);
	return response.data;
};

export const storeConsultation = async (appointmentId, payload) => {
	const response = await api.post(`/appointments/${appointmentId}/consultations`, payload);
	return response.data;
};


export const uploadPatientMedicalTest = async (patientId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post(`/doctors/patients/${patientId}/upload-medical-test`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
};

export const uploadPatientXRay = async (patientId, file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post(`/doctors/patients/${patientId}/upload-xray`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
};