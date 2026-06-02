import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { fetchPatientMedicalTests, fetchPatientXrays } from "../services/patientMediaService";



const invalidateMediaQueries = (queryClient, patientId) => {
  queryClient.invalidateQueries({ queryKey: ["patient-media", "xrays", patientId] });
  queryClient.invalidateQueries({ queryKey: ["patient-media", "medical-tests", patientId] });
};



export const usePatientXraysQuery = (patientId) => {
  return useQuery({
    queryKey: ["patient-media", "xrays", patientId],
    queryFn: () => fetchPatientXrays(patientId),
    enabled: Boolean(patientId),
    refetchOnWindowFocus: false,
  });
};

export const usePatientMedicalTestsQuery = (patientId) => {
  return useQuery({
    queryKey: ["patient-media", "medical-tests", patientId],
    queryFn: () => fetchPatientMedicalTests(patientId),
    enabled: Boolean(patientId),
    refetchOnWindowFocus: false,
  });
};

export const uploadXrayForPatient = async ({ patientId, image }) => {
  const formData = new FormData();
  formData.append("patient_id", patientId);
  formData.append("image", image);

  const response = await api.post("/doctor/media/xrays", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const uploadMedicalTestsForPatient = async ({ patientId, image }) => {
  const formData = new FormData();
  formData.append("patient_id", patientId);
  formData.append("image", image);

  const response = await api.post("/doctor/media/medical-tests", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const useUploadXrayMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadXrayForPatient,
    onSuccess: (_, variables) => invalidateMediaQueries(queryClient, variables.patientId),
  });
};

export const useUploadMedicalTestsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMedicalTestsForPatient,
    onSuccess: (_, variables) => invalidateMediaQueries(queryClient, variables.patientId),
  });
};

