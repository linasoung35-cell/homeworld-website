import { ensureSchema } from "./_lib/db.js";

export async function onRequest({ env }) {
  if (!env.DB) return new Response("Database unavailable", { status: 503 });
  await ensureSchema(env.DB);
  const rows = await env.DB.prepare("SELECT id, updated_at FROM listings WHERE status = 'published' ORDER BY id").all();
  const base = "https://lina-online-shop-stellenportal.pages.dev";
  const urls = [
    `<url><loc>${base}/</loc></url>`,
    `<url><loc>${base}/stellenangebote</loc></url>`,
    ...(rows.results || []).map(row => {
      const loc = `${base}/stellenangebot?id=${encodeURIComponent(row.id)}`;
      const modified = row.updated_at ? `<lastmod>${new Date(row.updated_at.replace(" ", "T") + "Z").toISOString()}</lastmod>` : "";
      return `<url><loc>${loc}</loc>${modified}</url>`;
    })
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" }
  });
}
