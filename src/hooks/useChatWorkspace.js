import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMessagesByPatientId } from "../services/chatService";
import {
  useDoctorChatPatientThreadsQuery,
  usePatientMessagesQuery,
  useSendPatientMessageMutation,
} from "../repos/chatRepo";
import echo from "../services/echo";
import {
  buildNotification,
  normalizeBroadcastMessage,
  normalizeConversationPayload,
} from "../utils/chatUtils";
import { useAuthStore } from "../store/useAuthStore";

function playNotifySound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(920, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.14);
  } catch {
    // Ignore browser/device audio limitations.
  }
}

async function fetchMessagesForPatient(patientId) {
  const response = await getMessagesByPatientId(patientId);
  return normalizeConversationPayload(response);
}

export function useChatWorkspace({ isChatOpen = true } = {}) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?.id ? String(user.id) : null;
  const seenLatestByPatientRef = useRef({});
  const subscribedConversationsRef = useRef(new Set());

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadMap, setUnreadMap] = useState({});

  const threadsQuery = useDoctorChatPatientThreadsQuery(appliedSearch);
  const sendMessageMutation = useSendPatientMessageMutation();

  const threadsQueryRef = useRef(threadsQuery);
  useEffect(() => {
    threadsQueryRef.current = threadsQuery;
  }, [threadsQuery]);

  const selectedPatientId = selectedPatient?.id;
  const messagesQuery = usePatientMessagesQuery(selectedPatientId, {
    staleTime: Infinity,
  });
  const selectedpatientuserid = selectedPatient?.userid;

  const sourcePatients = threadsQuery.data || [];

  const sortedPatients = useMemo(() => {
    const list = [...sourcePatients];
    list.sort((a, b) => {
      const aUnread = Number(unreadMap[a.id] ?? a.unread_count ?? 0);
      const bUnread = Number(unreadMap[b.id] ?? b.unread_count ?? 0);
      if (aUnread !== bUnread) return bUnread - aUnread;
      return Number(a.id) - Number(b.id);
    });
    return list;
  }, [sourcePatients, unreadMap]);

  const totalUnreadCount = useMemo(() => {
    return sourcePatients.reduce((sum, patient) => {
      return sum + Number(unreadMap[patient.id] ?? patient.unread_count ?? 0);
    }, 0);
  }, [sourcePatients, unreadMap]);

  const messages = messagesQuery.data?.messages || [];

  const searchError = useMemo(() => {
    if (!appliedSearch || threadsQuery.isLoading) return "";
    return sourcePatients.length ? "" : "No patient found.";
  }, [appliedSearch, threadsQuery.isLoading, sourcePatients.length]);

  const isLoadingPatients = threadsQuery.isLoading;

  const markAsRead = (patientId) => {
    setUnreadMap((prev) => ({ ...prev, [patientId]: 0 }));
  };

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    markAsRead(patient.id);
  };

  const handleSearchByName = async (event) => {
    event.preventDefault();
    const value = searchQuery.trim();
    setAppliedSearch(value);
  };

  const handleSendMessage = async () => {
    if (!selectedPatientId) return;
    const body = newMessage.trim();
    if (!body) return;

    const queryKey = ["chat-messages", selectedPatientId];
    const previousThread = queryClient.getQueryData(queryKey) || { conversationId: null, messages: [] };
    const tempMessage = {
      id: `temp-${Date.now()}`,
      body,
      sender_user_id: user?.id ?? null,
      time: "sending...",
    };

    setNewMessage("");
    queryClient.setQueryData(queryKey, {
      ...previousThread,
      messages: [...previousThread.messages, tempMessage],
    });

    try {
      const response = await sendMessageMutation.mutateAsync({
        receiverId: Number(selectedpatientuserid || selectedPatientId),
        body,
      });

      let sentMessage = normalizeBroadcastMessage(response);

      if (!sentMessage?.id && response?.data?.message?.id) {
        sentMessage = {
          id: response.data.message.id,
          body: response.data.message.attributes?.body || response.data.message.body,
          sender_user_id: response.data.message.attributes?.sender_user_id || user?.id,
          time: response.data.message.attributes?.created_at,
        };
      }

      queryClient.setQueryData(queryKey, (currentThread = previousThread) => {
        const cleanMessages = currentThread.messages.filter(
          (message) => !String(message.id).startsWith("temp-")
        );

        const alreadyAppendedByEcho = cleanMessages.some(
          (msg) => String(msg.id) === String(sentMessage.id)
        );

        if (alreadyAppendedByEcho) {
          return {
            ...currentThread,
            messages: cleanMessages,
          };
        }

        return {
          conversationId: currentThread.conversationId ?? previousThread.conversationId,
          messages: cleanMessages.concat(sentMessage),
        };
      });

      // Refetch patient list without wiping message cache
      threadsQueryRef.current.refetch();
    } catch {
      queryClient.setQueryData(queryKey, previousThread);
    }
  };

  useEffect(() => {
    if (!selectedPatientId) return;

    const matchingPatient = sortedPatients.find((patient) => String(patient.id) === String(selectedPatientId));
    if (matchingPatient) {
      setSelectedPatient(matchingPatient);
    }
  }, [sortedPatients, selectedPatientId]);

  useEffect(() => {
    if (!sourcePatients.length) return undefined;

    let cancelled = false;

    const subscribeToThread = (patient, thread) => {
      const conversationId = thread?.conversationId;
      const channelName = conversationId ? `chat.${conversationId}` : null;

      if (!channelName || subscribedConversationsRef.current.has(channelName)) {
        return;
      }

      subscribedConversationsRef.current.add(channelName);

      echo.private(channelName).listen(".message.sent", (event) => {
        let incomingMessage = normalizeBroadcastMessage(event);

        if (!incomingMessage?.id && event?.message?.id) {
          incomingMessage = {
            id: event.message.id,
            body: event.message.attributes?.body || event.message.body,
            sender_user_id: event.message.attributes?.sender_user_id,
            time: event.message.attributes?.created_at,
          };
        }

        if (!incomingMessage?.id || !incomingMessage?.body) return;
        const matchesCurrentUser = currentUserId && String(incomingMessage.sender_user_id) === currentUserId;

        const queryKey = ["chat-messages", patient.id];
        queryClient.setQueryData(queryKey, (currentThread = { conversationId, messages: [] }) => {
          const isDuplicate = currentThread.messages.some(
            (msg) => String(msg.id) === String(incomingMessage.id)
          );

          if (isDuplicate) {
            return currentThread;
          }

          const cleanMessages = currentThread.messages.filter((msg) => {
            const tempMatchesCurrentUser = matchesCurrentUser && String(msg.id).startsWith("temp-") && msg.body === incomingMessage.body;
            return !tempMatchesCurrentUser;
          });

          return {
            conversationId: currentThread.conversationId ?? conversationId,
            messages: [...cleanMessages, incomingMessage],
          };
        });

        seenLatestByPatientRef.current[patient.id] = incomingMessage.id;
        threadsQueryRef.current.refetch();
      });
    };

    const hydrateThreads = async () => {
      const threads = await Promise.all(
        sourcePatients.map(async (patient) => {
          // Prevent overwriting active message history if already cached
          const cachedData = queryClient.getQueryData(["chat-messages", patient.id]);
          if (cachedData && cachedData.messages?.length > 0) {
            return { patient, thread: cachedData };
          }

          try {
            const thread = await queryClient.fetchQuery({
              queryKey: ["chat-messages", patient.id],
              queryFn: () => fetchMessagesForPatient(patient.userid || patient.id),
              staleTime: Infinity,
            });

            return { patient, thread };
          } catch {
            return { patient, thread: { conversationId: null, messages: [] } };
          }
        })
      );

      if (cancelled) return;

      threads.forEach(({ patient, thread }) => {
        // Merge without overwriting fresh optimistic updates
        queryClient.setQueryData(["chat-messages", patient.id], (existing) => existing || thread);

        const lastMessage = thread.messages.at(-1);
        if (lastMessage?.id) {
          seenLatestByPatientRef.current[patient.id] = lastMessage.id;
        }

        subscribeToThread(patient, thread);
      });
    };

    hydrateThreads();

    return () => {
      cancelled = true;
    };
  }, [queryClient, sourcePatients, user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;

    const channelName = `App.Models.User.${user.id}`;

    echo.private(channelName).notification((notification) => {
      const patientId = notification?.patient_id;
      if (!patientId) return;

      const patient = sourcePatients.find((entry) => String(entry.id) === String(patientId));
      if (!patient) return;

      const isActiveThread = String(selectedPatientId) === String(patient.id) && isChatOpen;
      const notificationId = String(notification?.message_id || notification?.conversation_id || Date.now());

      if (!isActiveThread) {
        const item = {
          ...buildNotification(patient, notification?.body || "New message received."),
          id: notificationId,
        };

        setUnreadMap((prev) => {
          const currentCount = Number(prev[patient.id] ?? patient.unread_count ?? 0);

          return {
            ...prev,
            [patient.id]: currentCount + 1,
          };
        });
        setNotifications((prev) => [item, ...prev.filter((entry) => entry.id !== item.id)].slice(0, 6));
        playNotifySound();
      }

      if (notification?.message_id) {
        seenLatestByPatientRef.current[patient.id] = String(notification.message_id);
      }

      threadsQueryRef.current.refetch();
    });

    return () => {
      echo.leave(channelName);
    };
  }, [isChatOpen, selectedPatientId, sourcePatients, user?.id]);

  useEffect(() => {
    return () => {
      subscribedConversationsRef.current.forEach((channelName) => {
        echo.leave(channelName);
      });
      subscribedConversationsRef.current.clear();
    };
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    newMessage,
    setNewMessage,
    selectedPatient,
    selectPatient,
    sortedPatients,
    notifications,
    unreadMap,
    totalUnreadCount,
    messages,
    searchError,
    isLoadingPatients,
    isLoadingMessages: messagesQuery.isLoading,
    handleSearchByName,
    handleSendMessage,
  };
}