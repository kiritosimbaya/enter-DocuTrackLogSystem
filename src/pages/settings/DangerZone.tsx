import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useDeleteAllDocuments } from "@/hooks/use-documents";
import PasswordConfirmDialog from "@/components/PasswordConfirmDialog";

const DangerZone = () => {
  const { toast } = useToast();
  const deleteAllDocuments = useDeleteAllDocuments();
  const [open, setOpen] = useState(false);

  const handleConfirmDelete = async () => {
    try {
      await deleteAllDocuments.mutateAsync();
      toast({ title: "All document logs have been deleted" });
      setOpen(false);
    } catch (err) {
      toast({
        title: "Failed to delete document logs",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Danger Zone
        </CardTitle>
        <CardDescription>
          Permanently delete all document logs from the database. This cannot be undone.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="destructive" onClick={() => setOpen(true)}>
          <Trash2 className="h-4 w-4" />
          Delete All Document Logs
        </Button>
      </CardContent>

      <PasswordConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Confirm Deletion"
        description="This will permanently delete all document logs. Departments, employees, and notification settings will not be affected. Enter the deletion password to proceed."
        confirmLabel="Delete All"
        isLoading={deleteAllDocuments.isPending}
        onConfirm={handleConfirmDelete}
      />
    </Card>
  );
};

export default DangerZone;
