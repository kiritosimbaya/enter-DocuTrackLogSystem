import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAppSettings, useUpdateAppSettings } from "@/hooks/use-app-settings";

const NotificationSettings = () => {
  const { data: settings, isLoading } = useAppSettings();
  const updateSettings = useUpdateAppSettings();
  const { toast } = useToast();
  const [email, setEmail] = useState("");

  useEffect(() => {
    setEmail(settings?.notification_source_email ?? "");
  }, [settings?.notification_source_email]);

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync(email.trim());
      toast({ title: "Notification settings saved" });
    } catch (err) {
      toast({
        title: "Failed to save notification settings",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Email Notifications</CardTitle>
        <CardDescription>
          This address will be used as the sender for endorsement notification emails. It must
          belong to a domain you have verified with your email provider (e.g. Resend) —
          personal addresses like Gmail/Yahoo cannot be used as a sender and will cause
          notifications to fail.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="source-email">Source Email</Label>
          <Input
            id="source-email"
            type="email"
            placeholder="notifications@yourcompany.com"
            value={email}
            disabled={isLoading}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <Button onClick={handleSave} disabled={updateSettings.isPending || isLoading}>
          Save
        </Button>
      </CardContent>
    </Card>
  );
};

export default NotificationSettings;
