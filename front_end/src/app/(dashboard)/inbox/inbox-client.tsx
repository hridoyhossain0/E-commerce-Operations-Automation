"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { DataTable } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/shared/search-bar";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/shared/empty-state";
import {
  getExceptionsAction,
  resolveExceptionAction,
} from "@/server/actions/triage";
import type { Exception, ExceptionSeverity } from "@/server/db/schema";
import { toast } from "sonner";
import { Clock, CheckCircle, UserPlus } from "lucide-react";

type ExceptionDetails = { orderNumber?: string; sku?: string };

function detailsOf(json: unknown): ExceptionDetails {
  return (json ?? {}) as ExceptionDetails;
}

const severityVariant: Record<ExceptionSeverity, "critical" | "warning" | "info"> = {
  critical: "critical",
  warning: "warning",
  needs_info: "info",
};

export function ExceptionInboxClient() {
  const [exceptions, setExceptions] = React.useState<Exception[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [severityFilter, setSeverityFilter] = React.useState<ExceptionSeverity[]>([]);
  const [selectedException, setSelectedException] = React.useState<Exception | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);
  const [isResolving, setIsResolving] = React.useState(false);

  const fetchExceptions = React.useCallback(
    async (searchTerm: string, severities: ExceptionSeverity[]) => {
      const result = await getExceptionsAction({
        search: searchTerm,
        severity: severities,
        status: ["open"],
      });

      if (result.success) {
        setExceptions(result.data.exceptions);
        setTotal(result.data.total);
      } else {
        toast.error("Failed to load exceptions", { description: result.error });
      }
      setLoading(false);
    },
    []
  );

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await getExceptionsAction({
        search,
        severity: severityFilter,
        status: ["open"],
      });
      if (cancelled) return;
      if (result.success) {
        setExceptions(result.data.exceptions);
        setTotal(result.data.total);
      } else {
        toast.error("Failed to load exceptions", { description: result.error });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [search, severityFilter]);

  const loadExceptions = React.useCallback(async () => {
    setLoading(true);
    await fetchExceptions(search, severityFilter);
  }, [fetchExceptions, search, severityFilter]);

  const handleRowClick = (exception: Exception) => {
    setSelectedException(exception);
    setIsDrawerOpen(true);
  };

  const handleResolve = async (id: string, note?: string) => {
    setIsResolving(true);
    const result = await resolveExceptionAction(id, note);
    if (result.success) {
      toast.success("Exception resolved");
      setIsDrawerOpen(false);
      loadExceptions();
    } else {
      toast.error("Failed to resolve", { description: result.error });
    }
    setIsResolving(false);
  };

  const severityTabs: { label: string; value: ExceptionSeverity | "all" }[] = [
    { label: "All", value: "all" },
    { label: "Critical", value: "critical" },
    { label: "Warning", value: "warning" },
    { label: "Needs Info", value: "needs_info" },
  ];

  const columns = [
    {
      key: "id",
      header: "ID",
      className: "w-24",
      render: (row: Exception) => <span className="text-mono-xs text-[var(--text-muted)] uppercase">{row.id.slice(0, 8)}</span>
    },
    {
      key: "type",
      header: "Type",
      render: (row: Exception) => (
        <div className="flex flex-col">
          <span className="font-medium text-sm">{row.type.replace(/_/g, " ")}</span>
          <span className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">
            {row.detailsJson ? JSON.stringify(row.detailsJson).slice(0, 50) + "..." : "No details"}
          </span>
        </div>
      )
    },
    {
      key: "reference",
      header: "Reference",
      render: (row: Exception) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm">{detailsOf(row.detailsJson).orderNumber || detailsOf(row.detailsJson).sku || "—"}</span>
        </div>
      )
    },
    {
      key: "severity",
      header: "Severity",
      render: (row: Exception) => (
        <Badge variant={severityVariant[row.severity as ExceptionSeverity]} dot>
          {row.severity.replace("_", " ")}
        </Badge>
      )
    },
    {
      key: "createdAt",
      header: "Age",
      render: (row: Exception) => {
        const diff = Date.now() - new Date(row.createdAt).getTime();
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours < 1) return "Just now";
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
      }
    },
    {
      key: "actions",
      header: "",
      align: "right" as const,
      render: (row: Exception) => (
        <Button variant="ghost" size="sm" onClick={(e) => {
          e.stopPropagation();
          handleResolve(row.id);
        }}>
          Quick Resolve
        </Button>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display">Exception Inbox</h1>
          <p className="text-[var(--text-secondary)] text-sm">Triage and resolve operational exceptions.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadExceptions}>
            Refresh
          </Button>
          <Button variant="primary" size="sm">
            Bulk Resolve
          </Button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center gap-4 border-b border-[var(--border)] pb-1">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-2 sm:pb-0">
          {severityTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                if (tab.value === "all") setSeverityFilter([]);
                else setSeverityFilter([tab.value]);
              }}
              className={cn(
                "px-4 py-2 text-sm font-medium border-b-2 transition-all whitespace-nowrap",
                (tab.value === "all" ? severityFilter.length === 0 : severityFilter.includes(tab.value))
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:border-[var(--border)]"
              )}
            >
              {tab.label}
              {tab.value === "all" && total > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[var(--surface-3)] text-[var(--text-muted)] text-[10px]">
                  {total}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="flex-1 w-full">
          <SearchBar
            placeholder="Search by ID, Order #, SKU..."
            value={search}
            onChange={setSearch}
            className="max-w-md ml-auto"
          />
        </div>
      </div>

      {/* Table Section */}
      <div className="flex-1 bg-[var(--surface)] rounded-[var(--radius-lg)] border border-[var(--border)] shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={exceptions}
          keyExtractor={(row) => row.id}
          onRowClick={handleRowClick}
          loading={loading}
          emptyMessage="All caught up!"
          emptyAction={
            <EmptyState
              illustration="inbox"
              title="All caught up!"
              description="No exceptions currently need attention. Great job!"
              action={<Button variant="secondary" onClick={loadExceptions}>Refresh View</Button>}
            />
          }
        />
      </div>

      {/* Detail Drawer */}
      <Drawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        title="Exception Detail"
        description={selectedException ? `${selectedException.type.replace(/_/g, " ")} — ${selectedException.id.slice(0, 8)}` : ""}
        size="md"
      >
        {selectedException && (
          <div className="flex flex-col gap-8">
            {/* Status & Severity */}
            <div className="flex items-center justify-between p-4 bg-[var(--surface-2)] rounded-[var(--radius-md)] border border-[var(--border)]">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Severity</span>
                <Badge variant={severityVariant[selectedException.severity as ExceptionSeverity]} dot size="md">
                  {selectedException.severity.replace("_", " ")}
                </Badge>
              </div>
              <div className="flex flex-col gap-1 text-right">
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">Status</span>
                <div className="flex items-center gap-2 text-sm font-medium">
                  <div className="h-2 w-2 rounded-full bg-[var(--accent)] animate-pulse" />
                  Open / Pending
                </div>
              </div>
            </div>

            {/* Context Info */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Contextual Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border border-[var(--border)] rounded-[var(--radius-md)]">
                  <span className="text-xs text-[var(--text-muted)] block mb-1">Order Reference</span>
                  <span className="text-mono-base font-medium">{detailsOf(selectedException.detailsJson).orderNumber || "N/A"}</span>
                </div>
                <div className="p-3 border border-[var(--border)] rounded-[var(--radius-md)]">
                  <span className="text-xs text-[var(--text-muted)] block mb-1">SKU / Item</span>
                  <span className="text-mono-base font-medium">{detailsOf(selectedException.detailsJson).sku || "N/A"}</span>
                </div>
              </div>
            </div>

            {/* Details JSON / Error Message */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Exception Details</h4>
              <div className="bg-[var(--surface-3)] p-4 rounded-[var(--radius-md)] font-mono text-xs overflow-auto max-h-60">
                <pre>{JSON.stringify(selectedException.detailsJson, null, 2)}</pre>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-auto pt-8 flex flex-col gap-3">
              <Button 
                variant="primary" 
                fullWidth 
                size="lg" 
                onClick={() => handleResolve(selectedException.id)}
                isLoading={isResolving}
                leftIcon={<CheckCircle className="h-4 w-4" />}
              >
                Resolve Exception
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" size="md" leftIcon={<Clock className="h-4 w-4" />}>
                  Snooze
                </Button>
                <Button variant="secondary" size="md" leftIcon={<UserPlus className="h-4 w-4" />}>
                  Assign
                </Button>
              </div>
              <Button variant="ghost" size="md" className="text-[var(--text-muted)]">
                View Related Order
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
