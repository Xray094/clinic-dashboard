import axios from "axios";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { useAuthStore } from "../store/useAuthStore";

window.Pusher = Pusher;
const isProduction = import.meta.env.PROD;
window.Pusher.logToConsole = true;
const reverbScheme = import.meta.env.VITE_REVERB_SCHEME || (isProduction ? "https" : "http");
const reverbHost = import.meta.env.VITE_REVERB_HOST || window.location.hostname;
const reverbPort = Number(
  import.meta.env.VITE_REVERB_PORT || (reverbScheme === "https" ? 443 : 8080),
);
const apiUrl =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const echo = new Echo({
  broadcaster: "reverb",
  key: import.meta.env.VITE_REVERB_APP_KEY || "localkey",
  wsHost: reverbHost,
  wsPort: reverbPort,
  wssPort: reverbPort,
  forceTLS: reverbScheme === "https",
  enabledTransports: [reverbScheme === "https" ? "wss" : "ws"],
  authorizer: (channel) => ({
    authorize: async (socketId, callback) => {
      try {
        const token = useAuthStore.getState().token;
        const response = await axios.post(
          `${apiUrl}/broadcasting/auth`,
          {
            socket_id: socketId,
            channel_name: channel.name,
          },
          token
            ? {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            : undefined,
        );

        callback(false, response.data);
      } catch (error) {
        callback(true, error);
      }
    },
  }),
});

export default echo;