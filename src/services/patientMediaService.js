import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "./api";

export const fetchPatientXrays = async (patientId) => {
  const response = await api.get(`/patients/${patientId}/media/xrays`);
  return mapMediaResponse(response);
};

export const fetchPatientMedicalTests = async (patientId) => {
  const response = await api.get(`/patients/${patientId}/media/medical-tests`);
  return mapMediaResponse(response);
};

const mapMediaResponse = (response) => {
  // Backend returns: { type, data: { collection, media: [...] } }
  return response?.data?.data?.media ?? response?.data?.data?.items ?? [];
};