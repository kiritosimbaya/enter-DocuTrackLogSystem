import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import {
  useExportAllDocuments,
  useImportDocuments,
} from "@/hooks/use-document-import-export";
import {
  downloadDocumentImportTemplate,
  exportDocumentsToExcel,
  parseDocumentsExcelFile,
} from "@/lib/document-excel";

const DataImportExport = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportAll = useExportAllDocuments();
  const importDocuments = useImportDocuments();
  const [importErrors, setImportErrors] = useState<{ rowNumber: number; message: string }[]>([]);
  const [lastImportedCount, setLastImportedCount] = useState<number | null>(null);

  const handleExport = async () => {
    try {
      const documents = await exportAll.mutateAsync();
      exportDocumentsToExcel(documents);
      toast({ title: `Exported ${documents.length} document(s) to Excel` });
    } catch (err) {
      toast({
        title: "Failed to export documents",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImportErrors([]);
    setLastImportedCount(null);

    try {
      const { rows, errors } = await parseDocumentsExcelFile(file);
      if (rows.length === 0) {
        toast({
          title: "No valid rows found in the file",
          description: errors.length > 0 ? `${errors.length} row(s) had errors.` : undefined,
          variant: "destructive",
        });
        setImportErrors(errors);
        return;
      }

      const summary = await importDocuments.mutateAsync(rows);
      setLastImportedCount(summary.insertedCount);
      setImportErrors(errors);

      toast({
        title: `Imported ${summary.insertedCount} document(s)`,
        description: errors.length > 0 ? `${errors.length} row(s) were skipped due to errors.` : undefined,
      });
    } catch (err) {
      toast({
        title: "Failed to import file",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Data Import &amp; Export</CardTitle>
        <CardDescription>
          Export all document logs to Excel, or bulk-import records from a spreadsheet.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExport} disabled={exportAll.isPending}>
            <Download className="h-4 w-4" />
            {exportAll.isPending ? "Exporting..." : "Export to Excel"}
          </Button>

          <Button variant="outline" onClick={() => downloadDocumentImportTemplate()}>
            <FileSpreadsheet className="h-4 w-4" />
            Download Import Template
          </Button>

          <Button onClick={() => fileInputRef.current?.click()} disabled={importDocuments.isPending}>
            <Upload className="h-4 w-4" />
            {importDocuments.isPending ? "Importing..." : "Import from Excel"}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileSelected}
          />
        </div>

        {lastImportedCount !== null && importErrors.length === 0 && (
          <Alert>
            <AlertTitle>Import complete</AlertTitle>
            <AlertDescription>
              {lastImportedCount} document(s) were imported successfully.
            </AlertDescription>
          </Alert>
        )}

        {importErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>
              {lastImportedCount !== null
                ? `Imported ${lastImportedCount} document(s), but ${importErrors.length} row(s) were skipped`
                : `${importErrors.length} row(s) had errors`}
            </AlertTitle>
            <AlertDescription>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {importErrors.slice(0, 10).map((err) => (
                  <li key={err.rowNumber}>
                    Row {err.rowNumber}: {err.message}
                  </li>
                ))}
              </ul>
              {importErrors.length > 10 && (
                <p className="mt-2">and {importErrors.length - 10} more...</p>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};

export default DataImportExport;
