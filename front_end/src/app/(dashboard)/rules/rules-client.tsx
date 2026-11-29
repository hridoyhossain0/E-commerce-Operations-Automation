"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DataTable } from "@/components/ui/table";
import { Drawer } from "@/components/ui/drawer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Edit,
  ChevronRight,
  Play,
  Eye,
  AlertTriangle,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  getRulesAction,
  createRuleAction,
  updateRuleAction,
  toggleRuleAction,
  deleteRuleAction,
  testRuleAction,
} from "@/server/actions/rules";
import type { ExceptionRule } from "@/server/db/schema";

type RuleSeverity = "critical" | "warning" | "info";
type ConditionType = "threshold" | "pattern" | "missing-field" | "cross-ref";

const CONDITION_TYPES: { value: ConditionType; label: string }[] = [
  { value: "threshold", label: "Threshold" },
  { value: "pattern", label: "Pattern Match" },
  { value: "missing-field", label: "Missing Field" },
  { value: "cross-ref", label: "Cross-Reference" },
];

export function RulesEngineClient() {
  const [rules, setRules] = React.useState<ExceptionRule[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [severityFilter, setSeverityFilter] = React.useState<string[]>([]);
  const [activeFilter, setActiveFilter] = React.useState<boolean | undefined>(undefined);
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [editingRule, setEditingRule] = React.useState<ExceptionRule | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const [testingRuleId, setTestingRuleId] = React.useState<string | null>(null);
  const [testResults, setTestResults] = React.useState<{ matchedCount: number; sampleMatches: Array<{ id: string; type: string }> } | null>(null);

  const fetchRules = React.useCallback(async () => {
    const result = await getRulesAction({
      search: search || undefined,
      severity: severityFilter.length > 0 ? severityFilter : undefined,
      isActive: activeFilter,
    });
    if (result.success) {
      setRules(result.data.rules);
      setTotal(result.data.total);
    } else {
      toast.error("Failed to load rules", { description: result.error });
    }
    setLoading(false);
  }, [search, severityFilter, activeFilter]);

  React.useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleCreate = () => {
    setEditingRule(null);
    setIsCreating(true);
    setIsDrawerOpen(true);
  };

  const handleEdit = (rule: ExceptionRule) => {
    setEditingRule(rule);
    setIsCreating(false);
    setIsDrawerOpen(true);
  };

  const handleToggle = async (ruleId: string) => {
    const result = await toggleRuleAction(ruleId);
    if (result.success) {
      toast.success("Rule updated");
      fetchRules();
    } else {
      toast.error("Failed to toggle rule", { description: result.error });
    }
  };

  const handleDelete = async (ruleId: string) => {
    if (!window.confirm("Are you sure you want to delete this rule?")) return;
    const result = await deleteRuleAction(ruleId);
    if (result.success) {
      toast.success("Rule deleted");
      fetchRules();
    } else {
      toast.error("Failed to delete rule", { description: result.error });
    }
  };

  const handleTest = async (ruleId: string) => {
    setTestingRuleId(ruleId);
    setTestResults(null);
    const result = await testRuleAction(ruleId);
    if (result.success) {
      setTestResults(result.data);
    } else {
      toast.error("Test failed", { description: result.error });
    }
    setTestingRuleId(null);
  };

  const handleSave = async (data: {
    name: string;
    conditionType: ConditionType;
    thresholdValue?: number;
    severity: string;
    isActive?: boolean;
  }) => {
    const result = editingRule
      ? await updateRuleAction(editingRule.id, data)
      : await createRuleAction(data);

    if (result.success) {
      toast.success(`Rule ${editingRule ? "updated" : "created"}`);
      setIsDrawerOpen(false);
      setEditingRule(null);
      setIsCreating(false);
      fetchRules();
    } else {
      toast.error(`Failed to ${editingRule ? "update" : "create"} rule`, { description: result.error });
    }
  };

  const columns = [
    {
      key: "name",
      header: "Rule Name",
      render: (row: ExceptionRule) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium">{row.name}</span>
          <span className="text-xs text-[var(--text-muted)]">{row.conditionType}</span>
        </div>
      ),
    },
    {
      key: "severity",
      header: "Severity",
      render: (row: ExceptionRule) => (
        <Badge variant={row.severity === "critical" ? "critical" : row.severity === "warning" ? "warning" : "info"}>
          {row.severity}
        </Badge>
      ),
    },
    {
      key: "isActive",
      header: "Enabled",
      render: (row: ExceptionRule) => (
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{row.isActive ? "Active" : "Inactive"}</span>
        </div>
      ),
    },
    {
      key: "lastTriggered",
      header: "Last Triggered",
      render: (row: ExceptionRule) => (
        <span className="font-mono text-xs text-[var(--text-muted)]">—</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row: ExceptionRule) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => handleTest(row.id)} disabled={testingRuleId === row.id}>
            {testingRuleId === row.id ? (
              <Eye className="h-3 w-3 animate-spin" />
            ) : (
              <Play className="h-3 w-3" />
            )}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleEdit(row)}>
            <Edit className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleToggle(row.id)}>
            {row.isActive ? (
              <ShieldAlert className="h-3 w-3" />
            ) : (
              <AlertTriangle className="h-3 w-3" />
            )}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleDelete(row.id)}>
            <Trash2 className="h-3 w-3 text-[var(--critical-text)]" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-display text-[var(--text-primary)]">Rules Engine</h1>
          <p className="text-body text-[var(--text-secondary)]">
            Automate exception triage with rules that trigger based on conditions you define.
          </p>
        </div>
        <Button onClick={handleCreate} disabled={loading}>
          <Plus className="mr-2 h-4 w-4" />
          Create Rule
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <p className="text-caption text-[var(--text-muted)] mb-1">Total Rules</p>
            <p className="text-2xl font-mono font-bold text-[var(--text-primary)]">{total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-caption text-[var(--text-muted)] mb-1">Active Rules</p>
            <p className="text-2xl font-mono font-bold text-[var(--text-primary)]">
              {rules.filter(r => r.isActive).length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-caption text-[var(--text-muted)] mb-1">Critical Rules</p>
            <p className="text-2xl font-mono font-bold text-[var(--critical-text)]">
              {rules.filter(r => r.severity === "critical").length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4 mb-4 items-center">
        <Input
          placeholder="Search rules..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
        <Select value={severityFilter.join(",")} onValueChange={(v) => setSeverityFilter(v ? v.split(",") : [])}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="info">Info</SelectItem>
          </SelectContent>
        </Select>
        <Select value={activeFilter !== undefined ? String(activeFilter) : ""} onValueChange={(v) => setActiveFilter(v === "" ? undefined : v === "true")}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Enabled Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All</SelectItem>
            <SelectItem value="true">Enabled</SelectItem>
            <SelectItem value="false">Disabled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={rules}
        keyExtractor={(row) => row.id}
        loading={loading}
        emptyMessage="No rules yet"
        emptyAction={
          <Button variant="outline" onClick={handleCreate} disabled={loading}>
            <Plus className="mr-2 h-3 w-3" />
            Create Rule
          </Button>
        }
      />
    </div>

    <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen} title={editingRule ? "Edit Rule" : "Create Rule"} size="lg">
      <form onSubmit={async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target as HTMLFormElement);
        const conditionType = formData.get("conditionType") as ConditionType;
        const thresholdValue = formData.get("thresholdValue");
        const severity = formData.get("severity") as string;
        const name = formData.get("name") as string;

        await handleSave({
          name,
          conditionType,
          thresholdValue: thresholdValue ? Number(thresholdValue) : undefined,
          severity,
          isActive: true,
        });
      }}>
        <div className="space-y-4">
          <div>
            <Label>Rule Name</Label>
            <Input name="name" defaultValue={editingRule?.name ?? ""} required />
          </div>
          <div>
            <Label>Condition Type</Label>
            <Select name="conditionType" defaultValue={editingRule?.conditionType ?? "threshold"}>
              <SelectTrigger>
                <SelectValue placeholder="Select condition type" />
              </SelectTrigger>
              <SelectContent>
                {CONDITION_TYPES.map((ct) => (
                  <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Severity</Label>
            <Select name="severity" defaultValue={editingRule?.severity ?? "warning"}>
              <SelectTrigger>
                <SelectValue placeholder="Select severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Switch id="isActive" defaultChecked={editingRule?.isActive ?? true} />
            <label className="text-sm text-[var(--text-secondary)]">Enabled</label>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="secondary" onClick={() => { setIsDrawerOpen(false); setEditingRule(null); }}>
              Cancel
            </Button>
            <Button type="submit">
              {editingRule ? "Update Rule" : "Create Rule"}
            </Button>
          </div>
        </div>
      </form>
    </Drawer>
    </>
  );
}