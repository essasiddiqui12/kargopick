import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";

const mockToken = randomBytes(32).toString("hex");
const sessions = new Map();
let databaseAvailable = true;
const database = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  res.setHeader("Content-Type", "application/json");
  const send = (status, json) => { res.statusCode = status; res.end(JSON.stringify(json)); };
  if (!databaseAvailable) return send(503, { message: "Fixture database unavailable" });
  if (u.pathname.endsWith("/admin_sessions")) {
    if (req.method === "POST") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = JSON.parse(Buffer.concat(chunks));
      sessions.set(body.id, body.created_at);
      return send(201, []);
    }
    const id = u.searchParams.get("id")?.slice(3);
    if (req.method === "DELETE") {
      sessions.delete(id);
      return send(200, []);
    }
    const cutoff = u.searchParams.get("created_at")?.slice(4) ?? "";
    return send(200, sessions.has(id) && sessions.get(id) >= cutoff ? [{ id }] : []);
  }
  return send(200, []);
});
database.listen(Number(process.env.KARGO_FIXTURE_DB_PORT ?? 3053), "127.0.0.1");
await once(database, "listening");
const dbUrl = `http://127.0.0.1:${database.address().port}`;

async function serve(password, run) {
  const socket = http.createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const url = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SITE_URL: url, NEXT_PUBLIC_SUPABASE_URL: dbUrl, SUPABASE_SERVICE_ROLE_KEY: "fixture-only", KARGOPICK_ADMIN_PASSWORD: password }, stdio: ["ignore", "ignore", "inherit"],
  });
  try {
    let reachable = false;
    for (let i = 0; i < 70; i++) {
      if (child.exitCode !== null) break;
      try { await fetch(url + "/api/admin/login", { redirect: "manual" }); reachable = true; break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 120));
    }
    assert.ok(reachable, "local app did not start");
    await run(url);
  } finally {
    if (child.exitCode === null) { child.kill(); await once(child, "exit"); }
  }
}
const req = (url, path, options={}) => fetch(url + path, { redirect: "manual", ...options });
const login = (url, password) => req(url, "/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
try {
  await serve("", async url => {
    assert.equal((await req(url, "/admin/login")).status, 503);
    assert.equal((await login(url, mockToken)).status, 503);
    assert.equal((await req(url, "/api/admin/orders")).status, 503);
  });
  await serve(mockToken, async url => {
    assert.equal((await req(url, "/api/admin/orders")).status, 401);
    assert.equal((await login(url, "incorrect-secret")).status, 401);
    const response = await login(url, mockToken);
    assert.equal(response.status, 200);
    const rawCookie = response.headers.get("set-cookie");
    assert.match(rawCookie, /HttpOnly/i);
    const cookie = rawCookie.split(";")[0];
    assert.equal(sessions.size, 1);
    const redirected = await req(url, "/admin/login", { headers: { cookie } });
    assert.match(redirected.headers.get("location") ?? "", /\/admin$/);
    databaseAvailable = false;
    assert.equal((await req(url, "/api/admin/orders", { headers: { cookie } })).status, 401);
    databaseAvailable = true;
    const token = [...sessions.keys()][0];
    sessions.set(token, "2020-01-01T00:00:00.000Z");
    assert.equal((await req(url, "/api/admin/orders", { headers: { cookie } })).status, 401);
  });
  console.log("Admin route lock, real-session-only authentication, expiry, and fail-closed behavior passed.");
} finally {
  database.close();
}
