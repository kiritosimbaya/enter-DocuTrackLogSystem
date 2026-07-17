import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type DocType = "incoming" | "outgoing";

export type DocumentRow = Tables<"documents"> & {
  department: { id: string; name: string } | null;
  endorsed_employee: { id: string; name: string; email: string } | null;
};

export type DocumentInsert = TablesInsert<"documents">;
export type DocumentUpdate = TablesUpdate<"documents">;

export interface DocumentFilters {
  search?: string;
  docType?: DocType | "all";
  departmentId?: string | "all";
  endorsedEmployeeId?: string | "all";
  date?: string | "all";
}

export function useDocuments(filters: DocumentFilters) {
  return useQuery({
    queryKey: ["documents", filters],
    queryFn: async () => {
      let query = supabase
        .from("documents")
        .select(
          "*, department:department_id(id, name), endorsed_employee:endorsed_employee_id(id, name, email)"
        )
        .order("logged_at", { ascending: false });

      if (filters.docType && filters.docType !== "all") {
        query = query.eq("doc_type", filters.docType);
      }
      if (filters.departmentId && filters.departmentId !== "all") {
        query = query.eq("department_id", filters.departmentId);
      }
      if (filters.endorsedEmployeeId && filters.endorsedEmployeeId !== "all") {
        query = query.eq("endorsed_employee_id", filters.endorsedEmployeeId);
      }
      if (filters.search) {
        query = query.ilike("document_name", `%${filters.search}%`);
      }
      if (filters.date && filters.date !== "all") {
        const start = `${filters.date}T00:00:00`;
        const end = `${filters.date}T23:59:59`;
        query = query.gte("logged_at", start).lte("logged_at", end);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as DocumentRow[];
    },
  });
}

export function useAddDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: DocumentInsert) => {
      const { data, error } = await supabase
        .from("documents")
        .insert(input)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useUpdateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: DocumentUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("documents")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useDeleteAllDocuments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("documents")
        .delete()
        .not("id", "is", null);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}

export function useSendDocumentNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (documentId: string) => {
      const { data, error } = await supabase.functions.invoke("send-document-notification", {
        body: { documentId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
  });
}
