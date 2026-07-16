import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useEmployees, useAddEmployee, useDeleteEmployee } from "@/hooks/use-employees";

const EmployeesManager = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { data: employees = [], isLoading } = useEmployees();
  const addEmployee = useAddEmployee();
  const deleteEmployee = useDeleteEmployee();
  const { toast } = useToast();

  const handleAdd = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail) return;
    try {
      await addEmployee.mutateAsync({ name: trimmedName, email: trimmedEmail });
      setName("");
      setEmail("");
    } catch (err) {
      toast({
        title: "Failed to add employee",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Employees</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder="Employee name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            type="email"
            placeholder="Employee email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button onClick={handleAdd} disabled={addEmployee.isPending}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : employees.length === 0 ? (
          <p className="text-sm text-muted-foreground">No employees yet.</p>
        ) : (
          <ul className="divide-y rounded-md border">
            {employees.map((emp) => (
              <li key={emp.id} className="flex items-center justify-between px-4 py-2">
                <div>
                  <p className="text-sm font-medium">{emp.name}</p>
                  <p className="text-xs text-muted-foreground">{emp.email}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteEmployee.mutate(emp.id)}
                  disabled={deleteEmployee.isPending}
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

export default EmployeesManager;
