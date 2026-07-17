import * as XLSX from "xlsx";
import { format } from "date-fns";
import type { DocumentRow } from "@/hooks/use-documents";

export const DOCUMENT_SHEET_NAME = "Documents";

export const DOCUMENT_COLUMNS = [
  "Type (Incoming/Outgoing)",
  "Document Name",
  "Department",
  "Date and Time Logged (YYYY-MM-DD HH:mm)",
  "General Manager's Note",
  "Department Manager's Note",
  "Division Chief's Note",
  "Department Secretary Remarks",
  "Endorsed Employee Name",
  "Endorsed Employee Email",
  "Has Compliance Date (Yes/No)",
  "Compliance Date (YYYY-MM-DD)",
  "Notification Sent (Yes/No)",
] as const;

export interface ParsedDocumentRow {
  rowNumber: number;
  docType: "incoming" | "outgoing";
  documentName: string;
  departmentName: string | null;
  loggedAt: string;
  gmNote: string | null;
  deptManagerNote: string | null;
  divisionChiefNote: string | null;
  secretaryRemarks: string | null;
  endorsedEmployeeName: string | null;
  endorsedEmployeeEmail: string | null;
  hasComplianceDate: boolean;
  complianceDate: string | null;
}

export interface ParseResult {
  rows: ParsedDocumentRow[];
  errors: { rowNumber: number; message: string }[];
}

const cell = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString();
  return String(v).trim();
};

const toYesNo = (v: boolean | null | undefined) => (v ? "Yes" : "No");

const formatDateTime = (iso: string | null | undefined) => {
  if (!iso) return "";
  try {
    return format(new Date(iso), "yyyy-MM-dd HH:mm");
  } catch {
    return "";
  }
};

const formatDateOnly = (iso: string | null | undefined) => {
  if (!iso) return "";
  try {
    return format(new Date(iso), "yyyy-MM-dd");
  } catch {
    return "";
  }
};

export function exportDocumentsToExcel(documents: DocumentRow[], fileName = "document-logs-export.xlsx") {
  const rows = documents.map((doc) => ({
    [DOCUMENT_COLUMNS[0]]: doc.doc_type === "incoming" ? "Incoming" : "Outgoing",
    [DOCUMENT_COLUMNS[1]]: doc.document_name,
    [DOCUMENT_COLUMNS[2]]: doc.department?.name ?? "",
    [DOCUMENT_COLUMNS[3]]: formatDateTime(doc.logged_at),
    [DOCUMENT_COLUMNS[4]]: doc.gm_note ?? "",
    [DOCUMENT_COLUMNS[5]]: doc.dept_manager_note ?? "",
    [DOCUMENT_COLUMNS[6]]: doc.division_chief_note ?? "",
    [DOCUMENT_COLUMNS[7]]: doc.secretary_remarks ?? "",
    [DOCUMENT_COLUMNS[8]]: doc.endorsed_employee?.name ?? "",
    [DOCUMENT_COLUMNS[9]]: doc.endorsed_employee?.email ?? "",
    [DOCUMENT_COLUMNS[10]]: toYesNo(doc.has_compliance_date),
    [DOCUMENT_COLUMNS[11]]: formatDateOnly(doc.compliance_date),
    [DOCUMENT_COLUMNS[12]]: toYesNo(doc.notification_sent),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: [...DOCUMENT_COLUMNS] });
  worksheet["!cols"] = DOCUMENT_COLUMNS.map(() => ({ wch: 26 }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, DOCUMENT_SHEET_NAME);
  XLSX.writeFile(workbook, fileName);
}

export function downloadDocumentImportTemplate(fileName = "document-log-import-template.xlsx") {
  const sampleRows = [
    {
      [DOCUMENT_COLUMNS[0]]: "Incoming",
      [DOCUMENT_COLUMNS[1]]: "Memo 2026-001",
      [DOCUMENT_COLUMNS[2]]: "Finance",
      [DOCUMENT_COLUMNS[3]]: formatDateTime(new Date().toISOString()),
      [DOCUMENT_COLUMNS[4]]: "Please review and endorse.",
      [DOCUMENT_COLUMNS[5]]: "",
      [DOCUMENT_COLUMNS[6]]: "",
      [DOCUMENT_COLUMNS[7]]: "",
      [DOCUMENT_COLUMNS[8]]: "",
      [DOCUMENT_COLUMNS[9]]: "",
      [DOCUMENT_COLUMNS[10]]: "No",
      [DOCUMENT_COLUMNS[11]]: "",
      [DOCUMENT_COLUMNS[12]]: "No",
    },
    {
      [DOCUMENT_COLUMNS[0]]: "Outgoing",
      [DOCUMENT_COLUMNS[1]]: "Letter to Supplier ABC",
      [DOCUMENT_COLUMNS[2]]: "Procurement",
      [DOCUMENT_COLUMNS[3]]: formatDateTime(new Date().toISOString()),
      [DOCUMENT_COLUMNS[4]]: "",
      [DOCUMENT_COLUMNS[5]]: "",
      [DOCUMENT_COLUMNS[6]]: "",
      [DOCUMENT_COLUMNS[7]]: "",
      [DOCUMENT_COLUMNS[8]]: "",
      [DOCUMENT_COLUMNS[9]]: "",
      [DOCUMENT_COLUMNS[10]]: "No",
      [DOCUMENT_COLUMNS[11]]: "",
      [DOCUMENT_COLUMNS[12]]: "No",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows, { header: [...DOCUMENT_COLUMNS] });
  worksheet["!cols"] = DOCUMENT_COLUMNS.map(() => ({ wch: 26 }));

  const instructionsWorksheet = XLSX.utils.aoa_to_sheet([
    ["Document Log Import Template - Instructions"],
    [""],
    ["1. Type (Incoming/Outgoing): must be exactly 'Incoming' or 'Outgoing'."],
    ["2. Document Name: required text."],
    ["3. Department: name of the department. Created automatically if it doesn't exist yet."],
    ["4. Date and Time Logged: format YYYY-MM-DD HH:mm, required."],
    ["5-8. Notes/Remarks: optional free text, only meaningful for Incoming documents."],
    ["9-10. Endorsed Employee Name/Email: optional. If provided, the employee is created automatically when not found (matched by email)."],
    ["11. Has Compliance Date: 'Yes' or 'No'."],
    ["12. Compliance Date: format YYYY-MM-DD, required only when Has Compliance Date is 'Yes'."],
    ["13. Notification Sent: informational only, ignored on import."],
    [""],
    ["Do not rename or reorder the header row in the 'Documents' sheet."],
  ]);
  instructionsWorksheet["!cols"] = [{ wch: 100 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, DOCUMENT_SHEET_NAME);
  XLSX.utils.book_append_sheet(workbook, instructionsWorksheet, "Instructions");
  XLSX.writeFile(workbook, fileName);
}

const parseYesNo = (v: string): boolean => v.trim().toLowerCase() === "yes";

const parseDateTime = (v: string): string | null => {
  if (!v) return null;
  const parsed = new Date(v);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
};

export async function parseDocumentsExcelFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames.includes(DOCUMENT_SHEET_NAME)
    ? DOCUMENT_SHEET_NAME
    : workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  const rows: ParsedDocumentRow[] = [];
  const errors: { rowNumber: number; message: string }[] = [];

  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2; // account for header row
    const typeValue = cell(raw[DOCUMENT_COLUMNS[0]]).toLowerCase();
    const documentName = cell(raw[DOCUMENT_COLUMNS[1]]);
    const departmentName = cell(raw[DOCUMENT_COLUMNS[2]]) || null;
    const loggedAtRaw = cell(raw[DOCUMENT_COLUMNS[3]]);
    const gmNote = cell(raw[DOCUMENT_COLUMNS[4]]) || null;
    const deptManagerNote = cell(raw[DOCUMENT_COLUMNS[5]]) || null;
    const divisionChiefNote = cell(raw[DOCUMENT_COLUMNS[6]]) || null;
    const secretaryRemarks = cell(raw[DOCUMENT_COLUMNS[7]]) || null;
    const endorsedEmployeeName = cell(raw[DOCUMENT_COLUMNS[8]]) || null;
    const endorsedEmployeeEmail = cell(raw[DOCUMENT_COLUMNS[9]]) || null;
    const hasComplianceDate = parseYesNo(cell(raw[DOCUMENT_COLUMNS[10]]));
    const complianceDateRaw = cell(raw[DOCUMENT_COLUMNS[11]]);

    const isBlankRow = !typeValue && !documentName && !loggedAtRaw;
    if (isBlankRow) return;

    if (typeValue !== "incoming" && typeValue !== "outgoing") {
      errors.push({ rowNumber, message: `Invalid Type "${cell(raw[DOCUMENT_COLUMNS[0]])}" - must be Incoming or Outgoing.` });
      return;
    }
    if (!documentName) {
      errors.push({ rowNumber, message: "Document Name is required." });
      return;
    }
    const loggedAt = parseDateTime(loggedAtRaw);
    if (!loggedAt) {
      errors.push({ rowNumber, message: "Date and Time Logged is missing or invalid." });
      return;
    }
    let complianceDate: string | null = null;
    if (hasComplianceDate) {
      const parsedCompliance = parseDateTime(complianceDateRaw);
      if (!parsedCompliance) {
        errors.push({ rowNumber, message: "Compliance Date is missing or invalid while Has Compliance Date is Yes." });
        return;
      }
      complianceDate = formatDateOnly(parsedCompliance);
    }

    rows.push({
      rowNumber,
      docType: typeValue as "incoming" | "outgoing",
      documentName,
      departmentName,
      loggedAt,
      gmNote,
      deptManagerNote,
      divisionChiefNote,
      secretaryRemarks,
      endorsedEmployeeName,
      endorsedEmployeeEmail,
      hasComplianceDate,
      complianceDate,
    });
  });

  return { rows, errors };
}
