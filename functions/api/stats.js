import { ensureSchema } from "../_lib/db.js";
import { isAuthenticated } from "../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (!env.DB) return Response.json({ error: "Datenbank nicht verfügbar." }, { status: 503 });
  await ensureSchema(env.DB);
  if (request.method === "POST") {
    await env.DB.prepare("INSERT INTO page_views DEFAULT VALUES").run();
  } else if (request.method !== "GET") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  if (request.method === "GET" && !(env.SESSION_SECRET && await isAuthenticated(request, env.SESSION_SECRET))) {
    return Response.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM page_views").first();
  return Response.json({ total: row?.total || 0 }, { headers: { "Cache-Control": "no-store" } });
}
