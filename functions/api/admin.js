import { createSession, isAuthenticated, sessionCookie, clearSessionCookie } from "../_lib/auth.js";

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
});

export async function onRequest({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ error: "Admin-Zugang ist nicht vollständig eingerichtet." }, 503);
  if (request.method === "GET") {
    return json({ authenticated: await isAuthenticated(request, env.SESSION_SECRET) });
  }
  if (request.method !== "POST") return json({ error: "Methode nicht erlaubt." }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Ungültige Anfrage." }, 400); }
  if (body.action === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
  }
  if (body.action !== "login" || typeof body.password !== "string") return json({ error: "Ungültige Anfrage." }, 400);
  if (body.password !== env.ADMIN_PASSWORD) return json({ error: "Das Passwort ist nicht korrekt." }, 401);
  const token = await createSession(env.SESSION_SECRET);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(token) });
}
