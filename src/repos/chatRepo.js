import { useMutation, useQuery } from "@tanstack/react-query";
import {
  getDoctorChatPatientThreads,
  getMessagesByPatientId,
  sendMessageToPatient,
} from "../services/chatService";
import {
  normalizeConversationPayload,
  normalizePatientThreadsPayload,
} from "../utils/chatUtils";

export const useDoctorChatPatientThreadsQuery = (search = "") => {
  return useQuery({
    queryKey: ["doctor", "chat", "patient-threads", search],
    queryFn: async () => {
      const response = await getDoctorChatPatientThreads(search ? { search } : {});
      return normalizePatientThreadsPayload(response);
    },
    refetchOnWindowFocus: false,
  });
};

export const usePatientMessagesQuery = (patientId, config = {}) => {
  return useQuery({
    queryKey: ["chat-messages", patientId],
    queryFn: async () => {
      const response = await getMessagesByPatientId(patientId);
      return normalizeConversationPayload(response);
    },
    enabled: Boolean(patientId),
    ...config,
  });
};

export const useSendPatientMessageMutation = () => {
  return useMutation({
    mutationFn: sendMessageToPatient,
  });
};
