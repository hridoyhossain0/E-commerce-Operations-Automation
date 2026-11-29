"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/shared/search-bar";
import { Drawer } from "@/components/ui/drawer";
import { getAnalyticsAction } from "@/server/actions/analytics";
import { toast } from "sonner";

type TimePeriod = "30d" | "90d" | "1y";

interface AnalyticsData {
  label: string;
  value: number;
}

const periods: TimePeriod[] = ["30d", "90d", "1y"];

export function AnalyticsClient() {
  const [data, setData] = React.useState<AnalyticsData[]>([]);
  const [period, setPeriod] = React.useState<TimePeriod>("30d");
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  const fetchData = React.useCallback(async () => {
    const result = await getAnalyticsAction(period, search);
    if (result.success) {
      setData(result.data.data);
    } else {
      toast.error("Failed to load analytics", { description: result.error });
    }
    setLoading(false);
  }, [period, search]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await fetchData();
      if (!cancelled) {
        console.log("Analytics loaded");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchData]);

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPeriod(e.target.value as TimePeriod);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-display text-[var(--text-primary)]">Operations Analytics</h1>
          <p className="text-body text-[var(--text-secondary)]">
            Track key operational metrics and visualize trends over time to improve efficiency and decision-making.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SearchBar 
            placeholder="Search metrics..." 
            value={search} 
            onChange={setSearch} 
            className="w-64" 
          />
          <select 
            value={period} 
            onChange={handlePeriodChange}
            className="rounded-md border border-[var(--border)] px-2 py-1 text-sm"
          >
            {periods.map((p) => (
              <option key={p} value={p}>
                {p === "30d" ? "Last 30 Days" : p === "90d" ? "Last 90 Days" : "Last Year"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-h3">Key Metrics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            {data.map((metric) => (
              <div key={metric.label} className="flex-1 bg-[var(--surface-2)] rounded-md p-5 text-center">
                <div className="text-2xl font-bold text-[var(--text-primary)]">{metric.value}</div>
                <div className="text-sm text-[var(--text-muted)]">{metric.label}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-h3">Trend Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative h-64 bg-[var(--surface-3)]">
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[var(--text-muted)]">Chart area (install charting library for full visualization)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-h3">Top Offenders</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left p-2 font-medium text-[var(--text-secondary)]">SKU / Type</th>
                <th className="text-left p-2 font-medium text-[var(--text-secondary)]">Exception Count</th>
                <th className="text-right p-2 font-medium text-[var(--text-secondary)]">Count</th>
              </tr>
            </thead>
            <tbody>
              {data.map((metric, index) => (
                <tr key={index} className="border-b border-[var(--border)]/50">
                  <td className="p-2 font-mono text-xs text-[var(--text-primary)]">{metric.label}</td>
                  <td className="p-2 text-[var(--text-secondary)]">{metric.value}</td>
                  <td className="p-2 font-mono text-xs text-right">{metric.value}</td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-[var(--text-muted)]">
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}