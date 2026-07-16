import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useDepartments, useAddDepartment, useDeleteDepartment } from "@/hooks/use-departments";

const DepartmentsManager = () => {
  const [name, setName] = useState("");
  const { data: departments = [], isLoading } = useDepartments();
  const addDepartment = useAddDepartment();
  const deleteDepartment = useDeleteDepartment();
  const { toast } = useToast();

  const handleAdd = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await addDepartment.mutateAsync(trimmed);
      setName("");
    } catch (err) {
      toast({
        title: "Failed to add department",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Departments</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="New department name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button onClick={handleAdd} disabled={addDepartment.isPending}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : departments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No departments yet.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {departments.map((dept) => (
              <li key={dept.id} className="flex items-center justify-between px-4 py-2">
                <span className="text-sm">{dept.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteDepartment.mutate(dept.id)}
                  disabled={deleteDepartment.isPending}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default DepartmentsManager;
