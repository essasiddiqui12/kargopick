import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";

export const SESSION_COOKIE = "kargopick-admin-session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const configuredPassword = () => {
  const value = process.env.KARGOPICK_ADMIN_PASSWORD;
  return value && value.length >= 24 ? value : null;
};
export function isAdminEnabled(): boolean {
  return configuredPassword() !== null;
}
function generateSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return "v2_" + Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

export async function createSession(): Promise<string> {
  if (!isAdminEnabled()) throw new Error("Admin login is disabled.");
  const id = generateSessionId();
  const { error } = await createAdminClient().from("admin_sessions")
    .insert({ id, created_at: new Date().toISOString() });
  if (error) throw new Error("Unable to create an admin session.");
  return id;
}
export async function getSessionToken(): Promise<string> {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? "";
}
export async function verifyPassword(password: string): Promise<boolean> {
  const expected = configuredPassword();
  return expected !== null && typeof password === "string" && password === expected;
}
export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminEnabled()) return false;
  return verifySessionToken(await getSessionToken());
}
export async function verifySessionToken(token: string): Promise<boolean> {
  if (!isAdminEnabled()) return false;
  if (!/^v2_[0-9a-f]{64}$/.test(token)) return false;
  try {
    const { data, error } = await createAdminClient().from("admin_sessions")
      .select("id").eq("id", token)
      .gte("created_at", new Date(Date.now() - MAX_AGE_MS).toISOString())
      .maybeSingle();
    return !error && data !== null && data.id === token;
  } catch {
    return false;
  }
}
export async function destroySession(): Promise<void> {
  const token = await getSessionToken();
  if (!/^v2_[0-9a-f]{64}$/.test(token)) return;
  try {
    await createAdminClient().from("admin_sessions").delete().eq("id", token);
  } catch {
    // The logout response clears the browser cookie even if the database is down.
  }
}
