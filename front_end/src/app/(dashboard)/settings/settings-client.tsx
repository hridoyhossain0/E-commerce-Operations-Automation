"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, UserPlus, Trash2, Edit, Save, AlertCircle } from "lucide-react";
import { getWorkspaceSettingsAction, updateWorkspaceSettingsAction } from "@/server/actions/settings";

type WorkspaceSettings = {
  name: string;
  currency: string;
  timezone: string;
  dateFormat?: string;
  language?: string;
};

type Member = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member";
  status: "active" | "invited";
};

type Invoice = {
  id: string;
  date: string;
  amount: number;
  status: "paid" | "pending" | "failed";
};

type NotificationPrefs = {
  exceptionAlerts: boolean;
  dailyDigest: boolean;
  weeklyReport: boolean;
  marketing: boolean;
};

export function SettingsClient() {
  const [activeTab, setActiveTab] = React.useState("general");
  const [loading, setLoading] = React.useState(true);
  const [settings, setSettings] = React.useState<WorkspaceSettings>({
    name: "",
    currency: "USD",
    timezone: "America/New_York",
    dateFormat: "MM/DD/YYYY",
    language: "en",
  });
  const [saving, setSaving] = React.useState(false);

  const [members, setMembers] = React.useState<Member[]>([]);
  const [inviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<"admin" | "member">("member");

  const [invoices, setInvoices] = React.useState<Invoice[]>([]);

  const [notifications, setNotifications] = React.useState<NotificationPrefs>({
    exceptionAlerts: true,
    dailyDigest: false,
    weeklyReport: true,
    marketing: false,
  });

  const [deleteConfirm, setDeleteConfirm] = React.useState(false);
  const [deleteWorkspaceName, setDeleteWorkspaceName] = React.useState("");

  const fetchSettings = React.useCallback(async () => {
    const result = await getWorkspaceSettingsAction();
    if (result.success) {
      setSettings(result.data);
      setNotifications(result.data.notificationPrefs || {
        exceptionAlerts: true,
        dailyDigest: false,
        weeklyReport: true,
        marketing: false,
      });
    } else {
      toast.error("Failed to load settings", { description: result.error });
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = await updateWorkspaceSettingsAction({ general: settings });
    if (result.success) {
      toast.success("General settings saved");
    } else {
      toast.error("Failed to save", { description: result.error });
    }
    setSaving(false);
  };

  const handleSaveNotifications = async () => {
    const result = await updateWorkspaceSettingsAction({ notificationPrefs: notifications });
    if (result.success) {
      toast.success("Notification preferences saved");
    } else {
      toast.error("Failed to save", { description: result.error });
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    // In real app, call invite API
    toast.success(`Invitation sent to ${inviteEmail} as ${inviteRole}`);
    setInviteDialogOpen(false);
    setInviteEmail("");
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm("Are you sure you want to remove this member?")) return;
    // In real app, call remove API
    toast.success("Member removed");
  };

  const handleDeleteWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteWorkspaceName !== settings.name) {
      toast.error("Workspace name does not match");
      return;
    }
    // In real app, call delete API
    toast.success("Workspace deletion initiated");
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-display text-[var(--text-primary)]">Settings</h1>
        <p className="text-body text-[var(--text-secondary)]">Configure your workspace, members, billing, and preferences.</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="danger">Danger Zone</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <form onSubmit={handleSaveGeneral}>
            <Card>
              <CardHeader>
                <CardTitle className="text-h3">Workspace Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Workspace Name</Label>
                    <Input
                      value={settings.name}
                      onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                      placeholder="My Workspace"
                    />
                  </div>
                  <div>
                    <Label>Currency</Label>
                    <Select value={settings.currency} onValueChange={(v) => setSettings({ ...settings, currency: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="CAD">CAD ($)</SelectItem>
                        <SelectItem value="AUD">AUD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Timezone</Label>
                    <Select value={settings.timezone} onValueChange={(v) => setSettings({ ...settings, timezone: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                        <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                        <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                        <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                        <SelectItem value="Europe/London">London (GMT/BST)</SelectItem>
                        <SelectItem value="Europe/Paris">Paris (CET/CEST)</SelectItem>
                        <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                        <SelectItem value="Australia/Sydney">Sydney (AEST/AEDT)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Date Format</Label>
                    <Select value={settings.dateFormat} onValueChange={(v) => setSettings({ ...settings, dateFormat: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                        <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                        <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-2">
                    <Label>Language</Label>
                    <Select value={settings.language} onValueChange={(v) => setSettings({ ...settings, language: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end pt-4 border-t border-[var(--border)]">
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value="members" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-h3">Team Members</CardTitle>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Invite Member
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Invite Team Member</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleInviteMember}>
                    <div className="space-y-4 py-4">
                      <div>
                        <Label>Email Address</Label>
                        <Input
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="colleague@example.com"
                          required
                        />
                      </div>
                      <div>
                        <Label>Role</Label>
                        <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as "admin" | "member")}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="member">Member</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setInviteDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit">Send Invitation</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Name</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Email</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Role</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Status</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-[var(--text-muted)]">
                        No members yet. Invite your first team member.
                      </td>
                    </tr>
                  ) : (
                    members.map((member) => (
                      <tr key={member.id} className="border-b border-[var(--border)]/50">
                        <td className="p-3 font-medium text-[var(--text-primary)]">{member.name}</td>
                        <td className="p-3 text-[var(--text-secondary)]">{member.email}</td>
                        <td className="p-3">
                          <Badge variant={member.role === "owner" ? "success" : member.role === "admin" ? "info" : "warning"}>
                            {member.role}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <Badge variant={member.status === "active" ? "success" : "warning"}>
                            {member.status}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <Button variant="ghost" size="sm" onClick={() => handleRemoveMember(member.id)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-h3">Current Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-h2 font-bold text-[var(--text-primary)]">Pro Plan</p>
                  <p className="text-sm text-[var(--text-muted)]">$49/month per workspace</p>
                </div>
                <Button variant="outline">Upgrade</Button>
              </div>
              <div className="grid gap-4 md:grid-cols-3 border-t border-[var(--border)] pt-4">
                <div className="bg-[var(--surface-2)] rounded-md p-4 text-center">
                  <p className="text-caption text-[var(--text-muted)] mb-1">Exceptions/Month</p>
                  <p className="text-2xl font-mono font-bold text-[var(--text-primary)]">10,000</p>
                </div>
                <div className="bg-[var(--surface-2)] rounded-md p-4 text-center">
                  <p className="text-caption text-[var(--text-muted)] mb-1">Team Members</p>
                  <p className="text-2xl font-mono font-bold text-[var(--text-primary)]">25</p>
                </div>
                <div className="bg-[var(--surface-2)] rounded-md p-4 text-center">
                  <p className="text-caption text-[var(--text-muted)] mb-1">API Calls/Day</p>
                  <p className="text-2xl font-mono font-bold text-[var(--text-primary)]">100,000</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-h3">Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Date</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Invoice</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Amount</th>
                    <th className="p-3 font-medium text-[var(--text-secondary)]">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-[var(--text-muted)]">No invoices yet</td>
                    </tr>
                  ) : (
                    invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b border-[var(--border)]/50">
                        <td className="p-3 text-[var(--text-secondary)]">{invoice.date}</td>
                        <td className="p-3 font-mono text-xs text-[var(--text-primary)]">{invoice.id}</td>
                        <td className="p-3 font-mono text-right text-[var(--text-primary)]">${invoice.amount.toFixed(2)}</td>
                        <td className="p-3">
                          <Badge variant={invoice.status === "paid" ? "success" : invoice.status === "pending" ? "warning" : "critical"}>
                            {invoice.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-h3">Email Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Exception Alerts</p>
                  <p className="text-sm text-[var(--text-muted)]">Real-time notifications for critical exceptions</p>
                </div>
                <Switch checked={notifications.exceptionAlerts} onCheckedChange={(v) => setNotifications({ ...notifications, exceptionAlerts: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Daily Digest</p>
                  <p className="text-sm text-[var(--text-muted)]">Summary of open exceptions each morning</p>
                </div>
                <Switch checked={notifications.dailyDigest} onCheckedChange={(v) => setNotifications({ ...notifications, dailyDigest: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Weekly Report</p>
                  <p className="text-sm text-[var(--text-muted)]">Ops metrics and trends every Monday</p>
                </div>
                <Switch checked={notifications.weeklyReport} onCheckedChange={(v) => setNotifications({ ...notifications, weeklyReport: v })} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">Marketing Updates</p>
                  <p className="text-sm text-[var(--text-muted)]">Product news, tips, and best practices</p>
                </div>
                <Switch checked={notifications.marketing} onCheckedChange={(v) => setNotifications({ ...notifications, marketing: v })} />
              </div>
              <div className="flex justify-end pt-4 border-t border-[var(--border)]">
                <Button onClick={handleSaveNotifications}>Save Preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="danger" className="space-y-6">
          <Card className="border-[var(--critical)]/30">
            <CardHeader>
              <CardTitle className="text-h3 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-[var(--critical)]" />
                Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-[var(--critical-bg)] border border-[var(--critical)]/20 rounded-md">
                <p className="text-body text-[var(--critical-text)]">
                  <strong>Warning:</strong> Deleting your workspace is permanent and cannot be undone.
                  All data including exceptions, orders, inventory, rules, and member invitations will be lost.
                </p>
              </div>
              <form onSubmit={handleDeleteWorkspace}>
                <div>
                  <Label>Type workspace name to confirm</Label>
                  <Input
                    value={deleteWorkspaceName}
                    onChange={(e) => setDeleteWorkspaceName(e.target.value)}
                    placeholder={settings.name}
                    className="max-w-xs"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="danger" disabled={deleteWorkspaceName !== settings.name}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Workspace
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}