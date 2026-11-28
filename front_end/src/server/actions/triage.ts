export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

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

export async function getExceptionsAction(workspaceId: string) {
  return fetchApi(`/exceptions?workspaceId=${workspaceId}`);
}

export async function resolveExceptionAction(id: string) {
  return fetchApi(`/exceptions/${id}/resolve`, {
    method: "POST",
  });
}
