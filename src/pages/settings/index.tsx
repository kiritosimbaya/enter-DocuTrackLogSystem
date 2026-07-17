import DepartmentsManager from "./DepartmentsManager";
import EmployeesManager from "./EmployeesManager";
import NotificationSettings from "./NotificationSettings";
import DataImportExport from "./DataImportExport";
import DangerZone from "./DangerZone";
import DashboardLoginSettings from "./DashboardLoginSettings";

const SettingsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage departments, employees, and notification preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <DepartmentsManager />
        <EmployeesManager />
      </div>

      <DashboardLoginSettings />

      <NotificationSettings />

      <DataImportExport />

      <DangerZone />
    </div>
  );
};

export default SettingsPage;
