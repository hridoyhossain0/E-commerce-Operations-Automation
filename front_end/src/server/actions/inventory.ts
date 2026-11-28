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

export async function getInventoryAction(workspaceId: string) {
  return fetchApi(`/inventory?workspaceId=${workspaceId}`);
}

export async function adjustStockAction(itemId: string, adjustment: number) {
  return fetchApi(`/inventory/${itemId}/adjust`, {
    method: "POST",
    body: JSON.stringify({ adjustment }),
  });
}
