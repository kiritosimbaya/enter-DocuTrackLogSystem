import { format } from "date-fns";
import { ArrowDownToLine, ArrowUpFromLine, Mail, MailCheck, Trash2 } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DocumentRow } from "@/hooks/use-documents";

interface DocumentTableProps {
  documents: DocumentRow[];
  isLoading: boolean;
  onEdit: (doc: DocumentRow) => void;
  onDelete: (doc: DocumentRow) => void;
}

const DocumentTable = ({ documents, isLoading, onEdit, onDelete }: DocumentTableProps) => {
  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Loading documents...</p>;
  }

  if (documents.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No documents found. Log a new document to get started.
      </p>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Document Name</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Date Logged</TableHead>
            <TableHead>Endorsed To</TableHead>
            <TableHead>Compliance Date</TableHead>
            <TableHead>Notification</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documents.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell>
                {doc.doc_type === "incoming" ? (
                  <Badge variant="secondary" className="gap-1">
                    <ArrowDownToLine className="h-3 w-3" /> Incoming
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <ArrowUpFromLine className="h-3 w-3" /> Outgoing
                  </Badge>
                )}
              </TableCell>
              <TableCell className="font-medium">{doc.document_name}</TableCell>
              <TableCell>{doc.department?.name ?? "—"}</TableCell>
              <TableCell>{format(new Date(doc.logged_at), "MMM d, yyyy h:mm a")}</TableCell>
              <TableCell>
                {doc.endorsed_employees.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {doc.endorsed_employees.map((emp) => (
                      <Badge key={emp.id} variant="secondary">
                        {emp.name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                {doc.has_compliance_date && doc.compliance_date
                  ? format(new Date(doc.compliance_date), "MMM d, yyyy")
                  : "—"}
              </TableCell>
              <TableCell>
                {doc.endorsed_employees.length > 0 ? (
                  doc.notification_sent ? (
                    <Badge className="gap-1 bg-emerald-600 hover:bg-emerald-600/90">
                      <MailCheck className="h-3 w-3" /> Sent
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="gap-1">
                      <Mail className="h-3 w-3" /> Pending
                    </Badge>
                  )
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(doc)}>
                    Update
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onDelete(doc)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default DocumentTable;
