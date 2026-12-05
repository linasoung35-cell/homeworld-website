import { ensureSchema } from "../_lib/db.js";
import { isAuthenticated } from "../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (!env.DB) return Response.json({ error: "Datenbank nicht verfügbar." }, { status: 503 });
  await ensureSchema(env.DB);
  if (request.method === "POST") {
    let listingId = null;
    try {
      const body = await request.json();
      const parsed = Number(body?.listing_id);
      if (Number.isInteger(parsed) && parsed > 0) listingId = parsed;
    } catch {}
    if (listingId !== null) {
      const listing = await env.DB.prepare("SELECT id FROM listings WHERE id = ? AND status = 'published'").bind(listingId).first();
      if (!listing) return Response.json({ error: "Stellenangebot nicht gefunden." }, { status: 404 });
    }
    await env.DB.prepare("INSERT INTO page_views (listing_id) VALUES (?)").bind(listingId).run();
    const total = await env.DB.prepare("SELECT COUNT(*) AS total FROM page_views").first();
    if (listingId !== null) {
      const row = await env.DB.prepare("SELECT COUNT(*) AS total FROM page_views WHERE listing_id = ?").bind(listingId).first();
      return Response.json({ total: total?.total || 0, listing_total: row?.total || 0 }, { headers: { "Cache-Control": "no-store" } });
    }
    return Response.json({ total: total?.total || 0 }, { headers: { "Cache-Control": "no-store" } });
  }
  if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
  if (!(env.SESSION_SECRET && await isAuthenticated(request, env.SESSION_SECRET))) {
    return Response.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  const total = await env.DB.prepare("SELECT COUNT(*) AS total FROM page_views").first();
  const byListing = await env.DB.prepare("SELECT listing_id, COUNT(*) AS total FROM page_views WHERE listing_id IS NOT NULL GROUP BY listing_id").all();
  return Response.json({ total: total?.total || 0, by_listing: byListing.results || [] }, { headers: { "Cache-Control": "no-store" } });
}