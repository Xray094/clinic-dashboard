import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { getPatientById, getPatients } from "../services/patientService";
import { normalizePatientPayload, normalizePatientsPayload } from "../utils/patientUtils";

const invalidatePatientQueries = (queryClient, patientId) => {
  queryClient.invalidateQueries({ queryKey: ["patient", patientId] });
  queryClient.invalidateQueries({ queryKey: ["admin", "patients"] });
  queryClient.invalidateQueries({ queryKey: ["secretary", "patients"] });
};

export const usePatientsQuery = () => {
  return useQuery({
    queryKey: ["patients"],
    queryFn: async () => {
      const response = await getPatients();
      return normalizePatientsPayload(response);
    },
  });
};

export const usePatientByIdQuery = (patientId) => {
  return useQuery({
    queryKey: ["patient", patientId],
    queryFn: async () => {
      const response = await getPatientById(patientId);
      return normalizePatientPayload(response);
    },
    enabled: Boolean(patientId),
  });
};

const buyPatientPackageApi = async ({ patientId, packageId, scope = "admin" }) => {
  const response = await api.post(`/${scope}/patients/${patientId}/buy-package`, {
    package_id: packageId,
  });

  return response.data;
};

export const useBuyPatientPackageMutation = (scope = "admin") => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ patientId, packageId }) => buyPatientPackageApi({ patientId, packageId, scope }),
    onSuccess: (_, variables) => invalidatePatientQueries(queryClient, variables.patientId),
  });
};
