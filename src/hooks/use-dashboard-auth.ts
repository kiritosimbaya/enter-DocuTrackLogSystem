import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const AUTH_STORAGE_KEY = "doc-log-auth";

export interface DashboardSession {
  username: string;
}

export function getStoredSession(): DashboardSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DashboardSession) : null;
  } catch {
    return null;
  }
}

export function clearStoredSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function storeSession(session: DashboardSession) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
}

export function useDashboardLogin() {
  return useMutation({
    mutationFn: async (input: { username: string; password: string }) => {
      const { data, error } = await supabase.functions.invoke("dashboard-auth", {
        body: { action: "login", ...input },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error ?? "Invalid username or password");
      storeSession({ username: input.username });
      return data;
    },
  });
}

export function useUpdateDashboardCredentials() {
  return useMutation({
    mutationFn: async (input: { username: string; password: string }) => {
      const { data, error } = await supabase.functions.invoke("dashboard-auth", {
        body: { action: "update", ...input },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error ?? "Failed to update credentials");
      storeSession({ username: input.username });
      return data;
    },
  });
}
