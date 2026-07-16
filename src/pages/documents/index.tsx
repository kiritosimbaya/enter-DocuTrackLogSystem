import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDocuments, type DocType, type DocumentRow } from "@/hooks/use-documents";
import { useDepartments } from "@/hooks/use-departments";
import { useEmployees } from "@/hooks/use-employees";
import DocumentFiltersBar from "./DocumentFiltersBar";
import DocumentTable from "./DocumentTable";
import DocumentFormDialog from "./DocumentFormDialog";

const DocumentsPage = () => {
  const [docType, setDocType] = useState<DocType | "all">("all");
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("all");
  const [endorsedEmployeeId, setEndorsedEmployeeId] = useState<string>("all");
  const [date, setDate] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<DocumentRow | null>(null);

  const { data: departments = [] } = useDepartments();
  const { data: employees = [] } = useEmployees();
  const { data: documents = [], isLoading } = useDocuments({
    docType,
    search,
    departmentId,
    endorsedEmployeeId,
    date,
  });

  const handleAddNew = () => {
    setEditingDocument(null);
    setDialogOpen(true);
  };

  const handleEdit = (doc: DocumentRow) => {
    setEditingDocument(doc);
    setDialogOpen(true);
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

      <DocumentTable documents={documents} isLoading={isLoading} onEdit={handleEdit} />

      <DocumentFormDialog open={dialogOpen} onOpenChange={setDialogOpen} document={editingDocument} />
    </div>
  );
};

export default DocumentsPage;
