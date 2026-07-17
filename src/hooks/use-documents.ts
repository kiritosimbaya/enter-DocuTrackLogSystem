import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type DocType = "incoming" | "outgoing";

export interface EndorsedEmployee {
  id: string;
  name: string;
  email: string;
}

export type DocumentRow = Tables<"documents"> & {
  department: { id: string; name: string } | null;
  endorsed_employees: EndorsedEmployee[];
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

const DOCUMENT_SELECT =
  "*, department:department_id(id, name), document_endorsed_employees(employee:employee_id(id, name, email))";

interface RawDocumentRow extends Tables<"documents"> {
  department: { id: string; name: string } | null;
  document_endorsed_employees: { employee: EndorsedEmployee | null }[] | null;
}

const normalizeDocument = (raw: RawDocumentRow): DocumentRow => {
  const { document_endorsed_employees, ...rest } = raw;
  return {
    ...rest,
    endorsed_employees: (document_endorsed_employees ?? [])
      .map((row) => row.employee)
      .filter((emp): emp is EndorsedEmployee => Boolean(emp)),
  };
};

export function useDocuments(filters: DocumentFilters) {
  return useQuery({
    queryKey: ["documents", filters],
    queryFn: async () => {
      let query = supabase
        .from("documents")
        .select(DOCUMENT_SELECT)
        .order("logged_at", { ascending: false });

      if (filters.docType && filters.docType !== "all") {
        query = query.eq("doc_type", filters.docType);
      }
      if (filters.departmentId && filters.departmentId !== "all") {
        query = query.eq("department_id", filters.departmentId);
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
      let documents = (data ?? []).map((row) => normalizeDocument(row as unknown as RawDocumentRow));

      if (filters.endorsedEmployeeId && filters.endorsedEmployeeId !== "all") {
        documents = documents.filter((doc) =>
          doc.endorsed_employees.some((emp) => emp.id === filters.endorsedEmployeeId)
        );
      }

      return documents;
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
    mutationFn: async ({
      id,
      endorsedEmployeeIds,
      ...updates
    }: DocumentUpdate & { id: string; endorsedEmployeeIds?: string[] }) => {
      const { data, error } = await supabase
        .from("documents")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;

      if (endorsedEmployeeIds !== undefined) {
        const { error: deleteError } = await supabase
          .from("document_endorsed_employees")
          .delete()
          .eq("document_id", id);
        if (deleteError) throw deleteError;

        if (endorsedEmployeeIds.length > 0) {
          const { error: insertError } = await supabase
            .from("document_endorsed_employees")
            .insert(endorsedEmployeeIds.map((employeeId) => ({ document_id: id, employee_id: employeeId })));
          if (insertError) throw insertError;
        }
      }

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
