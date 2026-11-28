"use client";

import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/shared/search-bar";
import { getExceptionsAction, resolveExceptionAction } from "@/server/actions/triage";
import { Exception } from "@/server/db/schema";
import { toast } from "@/components/ui/toast";

export function ExceptionInboxClient() {
  const [exceptions, setExceptions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filters, setFilters] = React.useState<string[]>([]);

  const loadExceptions = async () => {
    setLoading(true);
    // Placeholder workspace ID - in real app, get from context
    const result = await getExceptionsAction("workspace-id-placeholder");
    if (result.success) {
      setExceptions(result.data || []);
    } else {
      toast.error("Failed to load exceptions");
    }
    setLoading(false);
  };

  React.useEffect(() => {
    loadExceptions();
  }, []);

  const handleResolve = async (id: string) => {
    const result = await resolveExceptionAction(id);
    if (result.success) {
      toast.success("Exception resolved");
      loadExceptions();
    } else {
      toast.error("Failed to resolve exception");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-h1">Exception Inbox</h1>
        <Button onClick={loadExceptions} variant="outline" size="sm">Refresh</Button>
      </div>

      <SearchBar
        placeholder="Search orders, SKUs, or customers..."
        filters={[
          {
            key: "severity",
            label: "Severity",
            options: [
              { value: "critical", label: "Critical" },
              { value: "warning", label: "Warning" },
              { value: "needs_info", label: "Needs Info" },
            ],
          },
        ]}
        activeFilters={filters}
        onFilterChange={setFilters}
      />

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">Loading...</TableCell>
              </TableRow>
            ) : exceptions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-[var(--text-muted)]">No exceptions found.</TableCell>
              </TableRow>
            ) : (
              exceptions.map((exception) => (
                <TableRow key={exception.id}>
                  <TableCell className="font-mono">{exception.orderNumber || exception.sku || exception.id.slice(0, 8)}</TableCell>
                  <TableCell className="capitalize">{exception.type.replace("_", " ")}</TableCell>
                  <TableCell>
                    <Badge className={cn(
                      "capitalize",
                      exception.severity === "critical" ? "bg-[var(--critical)]/10 text-[var(--critical)]" :
                      exception.severity === "warning" ? "bg-[var(--warning)]/10 text-[var(--warning)]" :
                      "bg-[var(--info)]/10 text-[var(--info)]"
                    )}>
                      {exception.severity}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(exception.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleResolve(exception.id)}>Resolve</Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// Helper to fix potential missing cn import in this client file
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(" ");
}