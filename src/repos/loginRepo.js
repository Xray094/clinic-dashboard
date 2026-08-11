import { useMutation } from "@tanstack/react-query";
import { login } from "../services/loginService";
import { useAuthStore } from "../store/useAuthStore";

export const useLogin = (role = "doctor") => {
  const setAuth = useAuthStore((state) => state.setAuth);
  return useMutation({
    mutationFn: (payload) => login(payload, { role }),
    onSuccess: (response) => {
      setAuth(response.data.user, response.data.token);
    },
  });
};
