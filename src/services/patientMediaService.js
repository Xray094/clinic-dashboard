import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "./api";

export const fetchPatientXrays = async (patientId) => {
  const response = await api.get(`/patients/${patientId}/media/xrays`);
  return response.data.message;
};

export const fetchPatientMedicalTests = async (patientId) => {
  const response = await api.get(`/patients/${patientId}/media/medical-tests`);
  return response.data.message;
};

const mapMediaResponse = (response) => {
  // Backend returns: { type, data: { collection, media: [...] } }
  return response?.data?.data?.media ?? response?.data?.data?.items ?? [];
};