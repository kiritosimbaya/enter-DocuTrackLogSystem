import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { Department } from "@/hooks/use-departments";
import type { Employee } from "@/hooks/use-employees";

interface DocumentFiltersBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  departmentId: string;
  onDepartmentChange: (v: string) => void;
  endorsedEmployeeId: string;
  onEndorsedEmployeeChange: (v: string) => void;
  date: string;
  onDateChange: (v: string) => void;
  departments: Department[];
  employees: Employee[];
  onClearFilters: () => void;
}

const DocumentFiltersBar = ({
  search,
  onSearchChange,
  departmentId,
  onDepartmentChange,
  endorsedEmployeeId,
  onEndorsedEmployeeChange,
  date,
  onDateChange,
  departments,
  employees,
  onClearFilters,
}: DocumentFiltersBarProps) => {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <div className="relative w-full md:w-64">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Search document name..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <Select value={departmentId} onValueChange={onDepartmentChange}>
        <SelectTrigger className="w-full md:w-52">
          <SelectValue placeholder="Filter by Department" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Departments</SelectItem>
          {departments.map((dept) => (
            <SelectItem key={dept.id} value={dept.id}>
              {dept.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={endorsedEmployeeId} onValueChange={onEndorsedEmployeeChange}>
        <SelectTrigger className="w-full md:w-52">
          <SelectValue placeholder="Filter by Endorsed Employee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Employees</SelectItem>
          {employees.map((emp) => (
            <SelectItem key={emp.id} value={emp.id}>
              {emp.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        type="date"
        className="w-full md:w-44"
        value={date === "all" ? "" : date}
        onChange={(e) => onDateChange(e.target.value || "all")}
      />

      <Button variant="ghost" onClick={onClearFilters}>
        Clear Filters
      </Button>
    </div>
  );
};

export default DocumentFiltersBar;
