import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useUpdateDashboardCredentials } from "@/hooks/use-dashboard-auth";

const DashboardLoginSettings = () => {
  const { toast } = useToast();
  const updateCredentials = useUpdateDashboardCredentials();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSave = async () => {
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      toast({ title: "Username and password are required", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    try {
      await updateCredentials.mutateAsync({ username: trimmedUsername, password });
      toast({ title: "Dashboard login credentials updated" });
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast({
        title: "Failed to update login credentials",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Dashboard Login</CardTitle>
        <CardDescription>
          Set the username and password required to access the dashboard. Changing these will
          apply the next time someone signs in.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-username-setting">Username</Label>
          <Input
            id="login-username-setting"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter new username"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="login-password-setting">New Password</Label>
          <Input
            id="login-password-setting"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="login-password-confirm">Confirm New Password</Label>
          <Input
            id="login-password-confirm"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
          />
        </div>
        <Button onClick={handleSave} disabled={updateCredentials.isPending}>
          {updateCredentials.isPending ? "Saving..." : "Update Login Credentials"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default DashboardLoginSettings;
