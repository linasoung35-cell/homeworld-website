import { ensureSchema } from "../_lib/db.js";
import { isAuthenticated } from "../_lib/auth.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});
const fields = ["title", "category", "location", "employment_type", "salary", "description", "status"];

// Public display title cleanup for listing 1 only. The employment_type field is unchanged.
const publicListing = row => row && Number(row.id) === 1
  ? { ...row, title: row.title.replace(/\s*\bMinijob\b\s*/gi, " ").replace(/\s+([–—-])/g, " $1").replace(/([–—-])\s+/g, "$1 ").replace(/\s{2,}/g, " ").trim() }
  : row;

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Datenbankbindung DB fehlt." }, 503);
  await ensureSchema(env.DB);
  const url = new URL(request.url);
  const authenticated = env.SESSION_SECRET && await isAuthenticated(request, env.SESSION_SECRET);

  if (request.method === "GET") {
    const id = url.searchParams.get("id");
    if (id) {
      const row = authenticated
        ? await env.DB.prepare("SELECT * FROM listings WHERE id = ?").bind(id).first()
        : await env.DB.prepare("SELECT * FROM listings WHERE id = ? AND status = 'published'").bind(id).first();
      return row ? json(authenticated ? row : publicListing(row)) : json({ error: "Anzeige nicht gefunden." }, 404);
    }
    const result = authenticated
      ? await env.DB.prepare("SELECT * FROM listings ORDER BY created_at DESC, id DESC").all()
      : await env.DB.prepare("SELECT * FROM listings WHERE status = 'published' ORDER BY created_at DESC, id DESC").all();
    return json(authenticated ? (result.results || []) : (result.results || []).map(publicListing));
  }

  if (!authenticated) return json({ error: "Nicht angemeldet." }, 401);

  if (request.method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Ungültige Anfrage." }, 400); }
    if (!body.title?.trim() || !body.description?.trim()) return json({ error: "Titel und Beschreibung sind erforderlich." }, 400);
    const values = fields.map(f => f === "status" ? (body.status === "published" ? "published" : "draft") : String(body[f] ?? "").trim());
    const result = await env.DB.prepare("INSERT INTO listings (title, category, location, employment_type, salary, description, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)")
      .bind(...values).run();
    return json({ ok: true, id: result.meta.last_row_id }, 201);
  }

  if (request.method === "PUT") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Ungültige Anfrage." }, 400); }
    if (!body.id || !body.title?.trim() || !body.description?.trim()) return json({ error: "ID, Titel und Beschreibung sind erforderlich." }, 400);
    const values = fields.map(f => f === "status" ? (body.status === "published" ? "published" : "draft") : String(body[f] ?? "").trim());
    await env.DB.prepare("UPDATE listings SET title=?, category=?, location=?, employment_type=?, salary=?, description=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(...values, body.id).run();
    return json({ ok: true });
  }

  if (request.method === "DELETE") {
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "ID fehlt." }, 400);
    await env.DB.prepare("DELETE FROM listings WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }
  return json({ error: "Methode nicht erlaubt." }, 405);
}
