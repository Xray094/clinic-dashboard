import api from "./api";

const mapMeta = (meta) => ({
  page: meta?.current_page ?? 1,
  totalPages: meta?.last_page ?? 1,
  total: meta?.total ?? 0,
});

export const fetchSecretaryPatients = async (params = {}) => {
  const response = await api.get("/secretary/patients", {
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

export const fetchSecretaryPatient = async (patientId) => {
  const response = await api.get(`/secretary/patients/${patientId}`);
  return response.data;
};

export const fetchSecretaryPatientAppointments = async (patientId, params = {}) => {
  const response = await api.get(`/secretary/patients/${patientId}/appointments`, {
    params: {
      page: params.page,
      search: params.search || undefined,
      specialization: params.specialization || undefined,
      status: params.status || undefined,
      day: params.day || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

export const fetchSecretaryAppointmentById = async (appointmentId) => {
  const response = await api.get(`/appointments/${appointmentId}`);

  return response.data?.data ?? response.data ?? null;
};

export const saveSecretaryPatient = async (payload) => {
  const body = {
    first_name: payload.user?.first_name ?? payload.first_name,
    last_name: payload.user?.last_name ?? payload.last_name,
    email: payload.user?.email ?? payload.email,
    phone: payload.user?.phone ?? payload.phone,
    password: payload.user?.password ?? payload.password,
    emergency_contact_name: payload.emergency_contact_name,
    emergency_contact_phone: payload.emergency_contact_phone,
    allergies: payload.allergies,
    chronic_diseases: payload.chronic_diseases,
    weight: payload.weight ? Number(payload.weight) : null,
    height: payload.height ? Number(payload.height) : null,
    gender: payload.gender,
    blood_type: payload.blood_type,
    date_of_birth: payload.date_of_birth || null,
  };

  if (!body.password) {
    delete body.password;
  }

  const response = await api.post("/secretary/patients", body);
  return response.data;
};

export const buySecretaryPatientPackage = async ({ patientId, packageId }) => {
  const response = await api.post(`/secretary/patients/${patientId}/buy-package`, {
    package_id: packageId,
  });

  return response.data;
};

export const loginAsPatientForSecretary = async ({ email, password }) => {
  const response = await api.post("/secretary/patients/login-as-patient", {
    email,
    password,
  });

  return response.data;
};

export const fetchSecretaryAppointmentsToday = async () => {
  const response = await api.get('/secretary/doctors/count');

  return {
    count: response.data?.data?.doctors_count ?? 0,
  };
};

export const fetchSecretaryDoctors = async (params = {}) => {
  const response = await api.get('/secretary/doctors', {
    params: {
      page: params.page,
      search: params.search || undefined,
      status: params.status || undefined,
      specialization: params.specialization || undefined,
      gender: params.gender || undefined,
    },
  });

  return {
    data: response.data?.data ?? [],
    meta: mapMeta(response.data?.meta),
  };
};

export const fetchSecretaryDoctorAgenda = async (doctorId) => {
  const response = await api.get(`/secretary/doctors/${doctorId}/agenda`);

  return response.data?.data ?? response.data ?? {};
};

export const fetchSecretaryDoctorAvailableDays = async (doctorId) => {
  const response = await api.get(`/secretary/doctors/${doctorId}/available-days`);

  return response.data?.data ?? [];
};

export const fetchSecretaryDoctorAvailableSlots = async ({ doctorId, date }) => {
  const response = await api.get(`/secretary/doctors/${doctorId}/available-slots`, {
    params: { date },
  });

  return response.data?.data ?? [];
};

export const emergencyBookSecretaryAppointment = async (payload) => {
  const body = {
    doctor_id: payload.doctor_id,
    date: payload.date,
    start_time: payload.start_time,
    ...(payload.patient_id ? { patient_id: payload.patient_id } : {}),
    ...(payload.patient_name ? { patient_name: payload.patient_name } : {}),
    ...(payload.patient_phone ? { patient_phone: payload.patient_phone } : {}),
  };

  const response = await api.post('/secretary/emergency-book', body);

  return response.data;
};

export const blockSecretaryDoctorSlot = async (payload) => {
  const response = await api.post('/secretary/block-slot', {
    doctor_id: payload.doctor_id,
    date: payload.date,
    start_time: payload.start_time,
  });

  return response.data;
};
