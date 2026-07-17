import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useDocuments, useDeleteDocument, type DocType, type DocumentRow } from "@/hooks/use-documents";
import { useDepartments } from "@/hooks/use-departments";
import { useEmployees } from "@/hooks/use-employees";
import PasswordConfirmDialog from "@/components/PasswordConfirmDialog";
import DocumentFiltersBar from "./DocumentFiltersBar";
import DocumentTable from "./DocumentTable";
import DocumentFormDialog from "./DocumentFormDialog";

const DocumentsPage = () => {
  const { toast } = useToast();
  const [docType, setDocType] = useState<DocType | "all">("all");
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("all");
  const [endorsedEmployeeId, setEndorsedEmployeeId] = useState<string>("all");
  const [date, setDate] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<DocumentRow | null>(null);
  const [deletingDocument, setDeletingDocument] = useState<DocumentRow | null>(null);

  const { data: departments = [] } = useDepartments();
  const { data: employees = [] } = useEmployees();
  const { data: documents = [], isLoading } = useDocuments({
    docType,
    search,
    departmentId,
    endorsedEmployeeId,
    date,
  });
  const deleteDocument = useDeleteDocument();

  const handleAddNew = () => {
    setEditingDocument(null);
    setDialogOpen(true);
  };

  const handleEdit = (doc: DocumentRow) => {
    setEditingDocument(doc);
    setDialogOpen(true);
  };

  const handleDeleteRequest = (doc: DocumentRow) => {
    setDeletingDocument(doc);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDocument) return;
    try {
      await deleteDocument.mutateAsync(deletingDocument.id);
      toast({ title: "Document log deleted" });
      setDeletingDocument(null);
    } catch (err) {
      toast({
        title: "Failed to delete document log",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  const handleClearFilters = () => {
    setSearch("");
    setDepartmentId("all");
    setEndorsedEmployeeId("all");
    setDate("all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Document Logs</h1>
          <p className="text-sm text-muted-foreground">
            Track incoming and outgoing documents and their endorsement status.
          </p>
        </div>
        <Button onClick={handleAddNew}>
          <Plus className="h-4 w-4" />
          Log Document
        </Button>
      </div>

      <Tabs value={docType} onValueChange={(v) => setDocType(v as DocType | "all")}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="incoming">Incoming</TabsTrigger>
          <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
        </TabsList>
      </Tabs>

      <DocumentFiltersBar
        search={search}
        onSearchChange={setSearch}
        departmentId={departmentId}
        onDepartmentChange={setDepartmentId}
        endorsedEmployeeId={endorsedEmployeeId}
        onEndorsedEmployeeChange={setEndorsedEmployeeId}
        date={date}
        onDateChange={setDate}
        departments={departments}
        employees={employees}
        onClearFilters={handleClearFilters}
      />

      <DocumentTable
        documents={documents}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
      />

      <DocumentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} document={editingDocument} />

      <PasswordConfirmDialog
        open={Boolean(deletingDocument)}
        onOpenChange={(open) => !open && setDeletingDocument(null)}
        title="Confirm Deletion"
        description={`This will permanently delete "${deletingDocument?.document_name ?? ""}". This cannot be undone. Enter the deletion password to proceed.`}
        confirmLabel="Delete Document"
        isLoading={deleteDocument.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default DocumentsPage;

