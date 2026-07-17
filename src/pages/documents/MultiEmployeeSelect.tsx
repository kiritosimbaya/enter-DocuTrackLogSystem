import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { Employee } from "@/hooks/use-employees";

interface MultiEmployeeSelectProps {
  employees: Employee[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
}

const MultiEmployeeSelect = ({
  employees,
  selectedIds,
  onChange,
  placeholder = "Select employees",
}: MultiEmployeeSelectProps) => {
  const selectedEmployees = employees.filter((emp) => selectedIds.includes(emp.id));

  const toggleEmployee = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((existingId) => existingId !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const removeEmployee = (id: string) => {
    onChange(selectedIds.filter((existingId) => existingId !== id));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          className="h-auto min-h-10 w-full justify-between font-normal"
        >
          <div className="flex flex-1 flex-wrap gap-1">
            {selectedEmployees.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              selectedEmployees.map((emp) => (
                <Badge
                  key={emp.id}
                  variant="secondary"
                  className="gap-1 pr-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {emp.name}
                  <button
                    type="button"
                    className="rounded-full outline-none hover:bg-muted-foreground/20"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeEmployee(emp.id);
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))
            )}
          </div>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput placeholder="Search employees..." />
          <CommandList>
            <CommandEmpty>No employees found.</CommandEmpty>
            <CommandGroup>
              {employees.map((emp) => {
                const isSelected = selectedIds.includes(emp.id);
                return (
                  <CommandItem key={emp.id} onSelect={() => toggleEmployee(emp.id)}>
                    <Check className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
                    <div className="flex flex-col">
                      <span>{emp.name}</span>
                      <span className="text-xs text-muted-foreground">{emp.email}</span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default MultiEmployeeSelect;
