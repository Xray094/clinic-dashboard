import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import echo from "../services/echo";
import { useAuthStore } from "../store/useAuthStore";

export default function useDoctorAppointmentEvents() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const doctorId =
    user?.relationships?.doctor?.id ??
    user?.relationships?.doctor?.attributes?.id ??
    user?.doctor_id ??
    user?.attributes?.doctor_id ??
    null;

  useEffect(() => {
    if (!doctorId) return undefined;

    const channelName = `doctor.${doctorId}`;

    echo.private(channelName).listen(".appointment.changed", () => {
      queryClient.invalidateQueries({ queryKey: ["doctor-agenda", "me"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-dashboard"] });
    });

    return () => {
      echo.leave(channelName);
    };
  }, [doctorId, queryClient]);
}