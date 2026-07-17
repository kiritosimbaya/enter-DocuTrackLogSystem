import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useDepartments } from "@/hooks/use-departments";
import { useEmployees } from "@/hooks/use-employees";
import {
  useAddDocument,
  useUpdateDocument,
  useSendDocumentNotification,
  type DocumentRow,
  type DocType,
} from "@/hooks/use-documents";
import MultiEmployeeSelect from "./MultiEmployeeSelect";

interface DocumentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: DocumentRow | null;
}

const toDatetimeLocal = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const DocumentFormDialog = ({ open, onOpenChange, document }: DocumentFormDialogProps) => {
  const isEdit = Boolean(document);
  const { toast } = useToast();
  const { data: departments = [] } = useDepartments();
  const { data: employees = [] } = useEmployees();
  const addDocument = useAddDocument();
  const updateDocument = useUpdateDocument();
  const sendNotification = useSendDocumentNotification();

  const [docType, setDocType] = useState<DocType>("incoming");
  const [documentName, setDocumentName] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [loggedAt, setLoggedAt] = useState(toDatetimeLocal(new Date().toISOString()));
  const [gmNote, setGmNote] = useState("");
  const [deptManagerNote, setDeptManagerNote] = useState("");
  const [divisionChiefNote, setDivisionChiefNote] = useState("");
  const [secretaryRemarks, setSecretaryRemarks] = useState("");
  const [endorsedEmployeeIds, setEndorsedEmployeeIds] = useState<string[]>([]);
  const [hasComplianceDate, setHasComplianceDate] = useState(false);
  const [complianceDate, setComplianceDate] = useState("");

  useEffect(() => {
    if (!open) return;
    if (document) {
      setDocType(document.doc_type as DocType);
      setDocumentName(document.document_name);
      setDepartmentId(document.department_id ?? "");
      setLoggedAt(toDatetimeLocal(document.logged_at));
      setGmNote(document.gm_note ?? "");
      setDeptManagerNote(document.dept_manager_note ?? "");
      setDivisionChiefNote(document.division_chief_note ?? "");
      setSecretaryRemarks(document.secretary_remarks ?? "");
      setEndorsedEmployeeIds(document.endorsed_employees.map((emp) => emp.id));
      setHasComplianceDate(document.has_compliance_date);
      setComplianceDate(document.compliance_date ?? "");
    } else {
      setDocType("incoming");
      setDocumentName("");
      setDepartmentId("");
      setLoggedAt(toDatetimeLocal(new Date().toISOString()));
      setGmNote("");
      setDeptManagerNote("");
      setDivisionChiefNote("");
      setSecretaryRemarks("");
      setEndorsedEmployeeIds([]);
      setHasComplianceDate(false);
      setComplianceDate("");
    }
  }, [document, open]);

  const showReviewFields = isEdit && docType === "incoming";

  const isSaving = addDocument.isPending || updateDocument.isPending;

  const handleSave = async () => {
    if (!documentName.trim()) {
      toast({ title: "Document Name is required", variant: "destructive" });
      return;
    }
    if (!loggedAt) {
      toast({ title: "Date and Time Logged is required", variant: "destructive" });
      return;
    }

    const basePayload = {
      doc_type: docType,
      document_name: documentName.trim(),
      department_id: departmentId || null,
      logged_at: new Date(loggedAt).toISOString(),
    };

    try {
      if (!isEdit) {
        await addDocument.mutateAsync({
          ...basePayload,
          gm_note: docType === "incoming" ? gmNote.trim() || null : null,
        });
        toast({ title: "Document logged successfully" });
        onOpenChange(false);
        return;
      }

      const previousEndorsedIds = [...(document?.endorsed_employees.map((emp) => emp.id) ?? [])].sort();
      const previousNotificationSent = document?.notification_sent ?? false;

      const newEndorsedEmployeeIds = showReviewFields
        ? endorsedEmployeeIds
        : document?.endorsed_employees.map((emp) => emp.id) ?? [];
      const sortedNewIds = [...newEndorsedEmployeeIds].sort();
      const employeesChanged =
        sortedNewIds.length !== previousEndorsedIds.length ||
        sortedNewIds.some((id, index) => id !== previousEndorsedIds[index]);
      const shouldNotify =
        showReviewFields &&
        newEndorsedEmployeeIds.length > 0 &&
        (employeesChanged || !previousNotificationSent);
      const shouldClearNotification =
        employeesChanged && newEndorsedEmployeeIds.length === 0 && previousNotificationSent;

      const updatePayload = {
        id: document!.id,
        ...basePayload,
        gm_note: gmNote.trim() || null,
        dept_manager_note: showReviewFields ? deptManagerNote.trim() || null : document?.dept_manager_note ?? null,
        division_chief_note: showReviewFields ? divisionChiefNote.trim() || null : document?.division_chief_note ?? null,
        secretary_remarks: showReviewFields ? secretaryRemarks.trim() || null : document?.secretary_remarks ?? null,
        endorsedEmployeeIds: showReviewFields ? newEndorsedEmployeeIds : undefined,
        has_compliance_date: showReviewFields ? hasComplianceDate : document?.has_compliance_date ?? false,
        compliance_date: showReviewFields
          ? (hasComplianceDate ? complianceDate || null : null)
          : document?.compliance_date ?? null,
        ...(shouldNotify || shouldClearNotification
          ? { notification_sent: false, notification_sent_at: null }
          : {}),
      };

      await updateDocument.mutateAsync(updatePayload);
      toast({ title: "Document updated successfully" });
      onOpenChange(false);

      if (shouldNotify) {
        sendNotification.mutate(document!.id, {
          onSuccess: () => {
            toast({ title: "Notification email sent to endorsed employee(s)" });
          },
          onError: (err: unknown) => {
            toast({
              title: "Failed to send notification email",
              description: err instanceof Error ? err.message : undefined,
              variant: "destructive",
            });
          },
        });
      }
    } catch (err) {
      toast({
        title: "Something went wrong",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Update Document" : "Log New Document"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tagged As</Label>
            <RadioGroup
              value={docType}
              onValueChange={(v) => setDocType(v as DocType)}
              className="flex gap-6"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="incoming" id="doc-type-incoming" />
                <Label htmlFor="doc-type-incoming" className="font-normal">Incoming</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="outgoing" id="doc-type-outgoing" />
                <Label htmlFor="doc-type-outgoing" className="font-normal">Outgoing</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="document-name">Document Name</Label>
            <Input
              id="document-name"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="e.g. Memo 2026-001"
            />
          </div>

          <div className="space-y-2">
            <Label>{docType === "incoming" ? "Department Origin" : "Department Receiving"}</Label>
            <Select value={departmentId} onValueChange={setDepartmentId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="logged-at">Date and Time Logged</Label>
            <Input
              id="logged-at"
              type="datetime-local"
              value={loggedAt}
              onChange={(e) => setLoggedAt(e.target.value)}
            />
          </div>

          {docType === "incoming" && (
            <div className="space-y-2">
              <Label htmlFor="gm-note">General Manager's Note</Label>
              <Textarea
                id="gm-note"
                value={gmNote}
                onChange={(e) => setGmNote(e.target.value)}
                placeholder="General Manager's note"
              />
            </div>
          )}

          {showReviewFields && (
            <div className="space-y-4 rounded-md border bg-muted/30 p-4">
              <p className="text-sm font-medium text-muted-foreground">
                Review &amp; Endorsement
              </p>

              <div className="space-y-2">
                <Label htmlFor="dept-manager-note">Department Manager's Note</Label>
                <Textarea
                  id="dept-manager-note"
                  value={deptManagerNote}
                  onChange={(e) => setDeptManagerNote(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="division-chief-note">Division Chief's Note</Label>
                <Textarea
                  id="division-chief-note"
                  value={divisionChiefNote}
                  onChange={(e) => setDivisionChiefNote(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="secretary-remarks">Department Secretary Remarks</Label>
                <Textarea
                  id="secretary-remarks"
                  value={secretaryRemarks}
                  onChange={(e) => setSecretaryRemarks(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Endorsed to Employee(s)</Label>
                <MultiEmployeeSelect
                  employees={employees}
                  selectedIds={endorsedEmployeeIds}
                  onChange={setEndorsedEmployeeIds}
                  placeholder="Select one or more employees"
                />
              </div>

              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <Label htmlFor="has-compliance-date">Has Compliance Date</Label>
                  <p className="text-xs text-muted-foreground">
                    Enable to set a compliance deadline reminder
                  </p>
                </div>
                <Switch
                  id="has-compliance-date"
                  checked={hasComplianceDate}
                  onCheckedChange={(checked) => {
                    setHasComplianceDate(checked);
                    if (!checked) setComplianceDate("");
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="compliance-date">Compliance Date</Label>
                <Input
                  id="compliance-date"
                  type="date"
                  value={complianceDate}
                  disabled={!hasComplianceDate}
                  onChange={(e) => setComplianceDate(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DocumentFormDialog;
