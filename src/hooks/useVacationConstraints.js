import { useQuery } from "@tanstack/react-query";
import { fetchVacationConstraints } from "../services/vacationService";

export const useVacationConstraints = (doctorId) => {
  return useQuery({
    queryKey: ["vacation-constraints", doctorId],
    queryFn: () => fetchVacationConstraints(doctorId),
    enabled: Boolean(doctorId),
  });
};