import { API_URL } from "./triage";

export async function initializeWorkspaceAction(userId: string, name: string, slug: string) {
  const res = await fetch(`${API_URL}/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, name, slug }),
    credentials: "include",
  });
  return res.json();
}
