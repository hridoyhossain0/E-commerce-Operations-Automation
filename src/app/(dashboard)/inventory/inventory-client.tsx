"use client";

import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/shared/search-bar";
import { getInventoryAction, adjustStockAction } from "@/server/actions/inventory";

export function InventoryPageClient() {
  const [inventory, setInventory] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadInventory = async () => {
    setLoading(true);
    const result = await getInventoryAction("workspace-id-placeholder");
    if (result.success) {
      setInventory(result.data || []);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    loadInventory();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-h1">Inventory Ledger</h1>
        <Button onClick={loadInventory} variant="outline" size="sm">Refresh</Button>
      </div>

      <SearchBar
        placeholder="Search SKUs, product names, locations..."
      />

      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Safety Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10">Loading...</TableCell>
              </TableRow>
            ) : inventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-[var(--text-muted)]">No inventory items found.</TableCell>
              </TableRow>
            ) : (
              inventory.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono">{item.sku}</TableCell>
                  <TableCell>{item.productName}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{item.stockQuantity}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">{item.safetyStock}</TableCell>
                  <TableCell>
                    <Badge className={item.status === "healthy" ? "bg-[var(--success)]/10 text-[var(--success)]" : item.status === "low_stock" ? "bg-[var(--warning)]/10 text-[var(--warning)]" : item.status === "out_of_stock" ? "bg-[var(--critical)]/10 text-[var(--critical)]" : "bg-[var(--critical)]/10 text-[var(--critical)]"}>
                      {item.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>{item.warehouseLocation || "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">Adjust</Button>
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