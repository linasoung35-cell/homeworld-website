import { ensureSchema } from "../_lib/db.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  if (!env.DB) return Response.json({ error: "Datenbank nicht verfügbar." }, { status: 503 });
  await ensureSchema(env.DB);
  await env.DB.prepare("INSERT INTO page_views DEFAULT VALUES").run();
  const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM page_views").first();
  return Response.json({ total: row?.total || 0 }, {
    headers: { "Cache-Control": "no-store" }
  });
}
