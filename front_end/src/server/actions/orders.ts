import { API_URL } from "./triage";

async function fetchApi(endpoint: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    credentials: "include",
  });
  return res.json();
}

export async function getOrdersAction(workspaceId: string) {
  return fetchApi(`/orders?workspaceId=${workspaceId}`);
}

export async function updateOrderAddressAction(orderId: string, address: string) {
  return fetchApi(`/orders/${orderId}/address`, {
    method: "PUT",
    body: JSON.stringify({ address }),
  });
}
