import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { DocumentRow } from "@/hooks/use-documents";
import type { ParsedDocumentRow } from "@/lib/document-excel";

export interface ImportSummary {
  insertedCount: number;
  skipped: { rowNumber: number; message: string }[];
}

export function useExportAllDocuments() {
  return useMutation({
    mutationFn: async (): Promise<DocumentRow[]> => {
      const { data, error } = await supabase
        .from("documents")
        .select(
          "*, department:department_id(id, name), document_endorsed_employees(employee:employee_id(id, name, email))"
        )
        .order("logged_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((raw) => {
        const { document_endorsed_employees, ...rest } = raw as typeof raw & {
          document_endorsed_employees: { employee: { id: string; name: string; email: string } | null }[];
        };
        return {
          ...rest,
          endorsed_employees: (document_endorsed_employees ?? [])
            .map((row) => row.employee)
            .filter((emp): emp is { id: string; name: string; email: string } => Boolean(emp)),
        } as unknown as DocumentRow;
      });
    },
  });
}

export function useImportDocuments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rows: ParsedDocumentRow[]): Promise<ImportSummary> => {
      const skipped: { rowNumber: number; message: string }[] = [];

      const [{ data: existingDepartments, error: deptError }, { data: existingEmployees, error: empError }] =
        await Promise.all([
          supabase.from("departments").select("id, name"),
          supabase.from("employees").select("id, name, email"),
        ]);
      if (deptError) throw deptError;
      if (empError) throw empError;

      const departmentByName = new Map<string, string>(
        (existingDepartments ?? []).map((d) => [d.name.trim().toLowerCase(), d.id])
      );
      const employeeByEmail = new Map<string, string>(
        (existingEmployees ?? []).map((e) => [e.email.trim().toLowerCase(), e.id])
      );

      const newDepartmentNames = new Set<string>();
      const newEmployeeEmails = new Map<string, { name: string; email: string }>();

      for (const row of rows) {
        if (row.departmentName) {
          const key = row.departmentName.trim().toLowerCase();
          if (!departmentByName.has(key)) newDepartmentNames.add(row.departmentName.trim());
        }
        for (const email of row.endorsedEmployeeEmails) {
          const key = email.trim().toLowerCase();
          if (!employeeByEmail.has(key) && !newEmployeeEmails.has(key)) {
            newEmployeeEmails.set(key, { name: email.trim(), email: email.trim() });
          }
        }
      }

      if (newDepartmentNames.size > 0) {
        const { data: insertedDepartments, error } = await supabase
          .from("departments")
          .insert([...newDepartmentNames].map((name) => ({ name })))
          .select("id, name");
        if (error) throw error;
        for (const dept of insertedDepartments ?? []) {
          departmentByName.set(dept.name.trim().toLowerCase(), dept.id);
        }
      }

      if (newEmployeeEmails.size > 0) {
        const { data: insertedEmployees, error } = await supabase
          .from("employees")
          .insert([...newEmployeeEmails.values()])
          .select("id, name, email");
        if (error) throw error;
        for (const emp of insertedEmployees ?? []) {
          employeeByEmail.set(emp.email.trim().toLowerCase(), emp.id);
        }
      }

      const documentsToInsert = rows.map((row) => ({
        doc_type: row.docType,
        document_name: row.documentName,
        department_id: row.departmentName
          ? departmentByName.get(row.departmentName.trim().toLowerCase()) ?? null
          : null,
        logged_at: row.loggedAt,
        gm_note: row.gmNote,
        dept_manager_note: row.deptManagerNote,
        division_chief_note: row.divisionChiefNote,
        secretary_remarks: row.secretaryRemarks,
        has_compliance_date: row.hasComplianceDate,
        compliance_date: row.complianceDate,
      }));

      let insertedCount = 0;
      if (documentsToInsert.length > 0) {
        const { data: insertedDocuments, error } = await supabase
          .from("documents")
          .insert(documentsToInsert)
          .select("id");
        if (error) throw error;
        insertedCount = insertedDocuments?.length ?? documentsToInsert.length;

        const endorsements: { document_id: string; employee_id: string }[] = [];
        (insertedDocuments ?? []).forEach((doc, index) => {
          const row = rows[index];
          for (const email of row.endorsedEmployeeEmails) {
            const employeeId = employeeByEmail.get(email.trim().toLowerCase());
            if (employeeId) {
              endorsements.push({ document_id: doc.id, employee_id: employeeId });
            }
          }
        });

        if (endorsements.length > 0) {
          const { error: endorseError } = await supabase
            .from("document_endorsed_employees")
            .insert(endorsements);
          if (endorseError) throw endorseError;
        }
      }

      return { insertedCount, skipped };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}
