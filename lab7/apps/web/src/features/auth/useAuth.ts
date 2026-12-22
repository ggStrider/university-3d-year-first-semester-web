import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { fetchMe, fetchOrders, signIn, signOut } from "../../api/queries";
import type { AuthMode } from "../../api/queries";
import { authKeys, orderKeys, organizerKeys } from "../../api/queryKeys";
import { getAccessToken, setAccessToken, subscribeToken } from "../../api/token";

export function useAccessToken(): string | null {
  return useSyncExternalStore(subscribeToken, getAccessToken);
}

export function useCurrentUser() {
  const token = useAccessToken();
  const query = useQuery({ queryKey: authKeys.me, queryFn: fetchMe, enabled: token !== null });

  return {
    // у кеші може лежати користувач із минулої сесії, а токена вже немає
    user: token ? query.data : undefined,
    isPending: token !== null && query.isPending,
  };
}

interface Credentials {
  mode: AuthMode;
  email: string;
  password: string;
}

export function useSignIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mode, email, password }: Credentials) => signIn(mode, { email, password }),

    onSuccess: ({ accessToken, user }) => {
      setAccessToken(accessToken);
      // дані попереднього користувача цієї вкладки новому не показуємо
      queryClient.removeQueries({ queryKey: organizerKeys.all });
      queryClient.removeQueries({ queryKey: orderKeys.all });
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (everywhere: boolean) => signOut(everywhere),

    // Навіть якщо запит не дійшов, на цьому пристрої виходимо
    onSettled: () => {
      setAccessToken(null);
      queryClient.removeQueries({ queryKey: authKeys.all });
      queryClient.removeQueries({ queryKey: orderKeys.all });
      queryClient.removeQueries({ queryKey: organizerKeys.all });
    },
  });
}

export function useOrders() {
  const token = useAccessToken();

  return useQuery({ queryKey: orderKeys.all, queryFn: fetchOrders, enabled: token !== null });
}
