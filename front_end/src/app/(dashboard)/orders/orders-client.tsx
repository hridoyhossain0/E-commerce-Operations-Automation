"use client";

import * as React from "react";
import { DataTable } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/shared/search-bar";
import { Drawer } from "@/components/ui/drawer";
import { getOrdersAction } from "@/server/actions/orders";
import type { Order } from "@/server/db/schema";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

type OrderRow = Order & { itemCount: number };

export function OrdersPageClient() {
  const [orders, setOrders] = React.useState<OrderRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [selectedOrder, setSelectedOrder] = React.useState<OrderRow | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);

  const fetchOrders = React.useCallback(async (searchTerm: string) => {
    const result = await getOrdersAction({ search: searchTerm });
    if (result.success) {
      setOrders(result.data.orders);
      setTotal(result.data.total);
    } else {
      toast.error("Failed to load orders", { description: result.error });
    }
    setLoading(false);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await getOrdersAction({ search });
      if (cancelled) return;
      if (result.success) {
        setOrders(result.data.orders);
        setTotal(result.data.total);
      } else {
        toast.error("Failed to load orders", { description: result.error });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [search]);

  const loadOrders = React.useCallback(async () => {
    setLoading(true);
    await fetchOrders(search);
  }, [fetchOrders, search]);

  const columns = [
    {
      key: "orderNumber",
      header: "Order #",
      className: "font-mono font-medium",
      render: (row: OrderRow) => row.orderNumber
    },
    {
      key: "customer",
      header: "Customer",
      render: (row: OrderRow) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium">{row.customerName}</span>
          <span className="text-xs text-[var(--text-muted)]">{row.customerEmail}</span>
        </div>
      )
    },
    {
      key: "totalAmount",
      header: "Total",
      className: "text-right font-mono tabular-nums",
      render: (row: OrderRow) => `$${(row.totalAmount / 100).toFixed(2)}`
    },
    {
      key: "status",
      header: "Status",
      render: (row: OrderRow) => (
        <div className="flex flex-col gap-1 items-start">
          <Badge variant={row.fulfillmentStatus === "delivered" ? "success" : row.fulfillmentStatus === "exception" ? "critical" : "default"}>
            {row.fulfillmentStatus}
          </Badge>
          <Badge variant={row.paymentStatus === "paid" ? "success" : "muted"}>
            {row.paymentStatus}
          </Badge>
        </div>
      )
    },
    {
      key: "createdAt",
      header: "Date",
      render: (row: OrderRow) => new Date(row.orderDate).toLocaleDateString()
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: () => <ChevronRight className="h-4 w-4 text-[var(--text-muted)] inline-block" />
    }
  ];

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-display">Orders</h1>
          <p className="text-[var(--text-secondary)] text-sm">
            Monitor and manage all store orders.{total > 0 && <span className="font-mono tabular-nums"> · {total} total</span>}
          </p>
        </div>
        <Button variant="primary" size="sm">
          Export CSV
        </Button>
      </div>

      <SearchBar
        placeholder="Search by order #, email, customer name..."
        value={search}
        onChange={setSearch}
      />

      <div className="flex-1 bg-[var(--surface)] rounded-[var(--radius-lg)] border border-[var(--border)] shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={orders}
          keyExtractor={(row) => row.id}
          loading={loading}
          onRowClick={(row) => {
            setSelectedOrder(row);
            setIsDrawerOpen(true);
          }}
          emptyMessage="No orders found."
          emptyAction={
            <EmptyState
              illustration="order"
              title="No orders found"
              description="Your order sync might be delayed, or your store is empty."
              action={<Button variant="secondary" onClick={loadOrders}>Try Syncing Again</Button>}
            />
          }
        />
      </div>

      <Drawer
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        title={`Order ${selectedOrder?.orderNumber || ""}`}
        size="md"
      >
        {selectedOrder && (
          <div className="p-4 space-y-6">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Customer</h4>
              <p className="text-[var(--text-primary)] font-medium">{selectedOrder.customerName}</p>
              <p className="text-sm text-[var(--text-secondary)]">{selectedOrder.customerEmail}</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Shipping</h4>
              <p className="text-sm text-[var(--text-secondary)]">{selectedOrder.shippingAddress}</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">Details</h4>
              <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
                <span>Items Count</span>
                <span className="font-mono">{selectedOrder.itemCount}</span>
              </div>
              <div className="flex justify-between text-sm py-2 border-b border-[var(--border)]">
                <span>Total Amount</span>
                <span className="font-mono">${(selectedOrder.totalAmount / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
