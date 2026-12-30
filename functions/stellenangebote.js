import { ensureSchema } from "./_lib/db.js";

const BASE = "https://lina-online-shop-stellenportal.pages.dev";
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const plain = value => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export async function onRequestGet({ env }) {
  if (!env.DB) return new Response("Datenbank nicht verfügbar", { status: 503 });
  try {
    await ensureSchema(env.DB);
    const { results = [] } = await env.DB.prepare(
      "SELECT id, title, category, location, employment_type, salary, description FROM listings WHERE status = 'published' ORDER BY created_at DESC, id DESC LIMIT 100"
    ).all();
    const jobs = results.filter(job => /^\d+$/.test(String(job.id)));
    const items = jobs.map((job, index) => {
      const url = BASE + "/stellenangebot?id=" + encodeURIComponent(job.id);
      const summary = plain(job.description).slice(0, 240);
      const facts = [job.employment_type, job.location, job.salary].filter(Boolean)
        .map(value => '<span class="fact">' + esc(value) + '</span>').join("");
      return '<article class="job"><h2><a href="' + esc(url) + '">' + esc(job.title) + '</a></h2>' +
        '<div class="facts">' + facts + '</div>' +
        (summary ? '<p>' + esc(summary) + (plain(job.description).length > 240 ? '…' : '') + '</p>' : '') +
        '<p><a class="open" href="' + esc(url) + '">Stellenangebot ansehen →</a></p></article>';
    });
    const schema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Alle Stellenangebote – Lina Online Shop Stellenportal",
      "itemListElement": jobs.map((job, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "name": String(job.title || "Stellenangebot"),
        "url": BASE + "/stellenangebot?id=" + encodeURIComponent(job.id)
      }))
    };
    const html = `<!doctype html>
<html lang="de"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Alle Stellenangebote | Lina Online Shop Stellenportal</title>
<meta name="description" content="Alle aktuell veröffentlichten Stellenangebote von Lina Online Shop: Aufgaben, Beschäftigungsart, Arbeitsort und direkte Links zu jeder Anzeige.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${BASE}/stellenangebote">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b0b0b;color:#f7f4ed;font:16px/1.65 Arial,sans-serif}
.wrap{width:min(980px,calc(100% - 36px));margin:auto}header,footer{border-bottom:1px solid rgba(201,164,92,.3);padding:22px 0}
.brand{font-size:21px;font-weight:700;letter-spacing:.14em;color:#f7f4ed;text-decoration:none}.brand span{color:#c9a45c}
main{padding:48px 0 70px}h1{font-size:clamp(32px,5vw,48px);line-height:1.15;margin:8px 0 12px}
.lead{color:#c3bdb1;max-width:760px}.job{background:#171717;border:1px solid rgba(201,164,92,.3);border-radius:8px;padding:22px;margin:18px 0}
.job h2{font-size:21px;margin:0 0 10px}.job h2 a{color:#ead29b;text-decoration:none}.job p{color:#c3bdb1}.facts{display:flex;flex-wrap:wrap;gap:8px}.fact{border:1px solid rgba(201,164,92,.3);padding:5px 10px;border-radius:4px;color:#ead29b;font-size:13px}
.open{display:inline-block;background:#c9a45c;color:#100e09;text-decoration:none;padding:10px 15px;border-radius:4px;font-weight:bold}
.note{color:#a9a092;font-size:13px}footer{border-top:1px solid rgba(201,164,92,.3);border-bottom:0;color:#a9a092;font-size:13px}
</style></head><body>
<header><div class="wrap"><a class="brand" href="/">Lina <span>Online Shop</span></a></div></header>
<main class="wrap"><p class="note"><a href="/">Zur Startseite</a></p>
<h1>Alle Stellenangebote</h1>
<p class="lead">Hier findest du alle aktuell veröffentlichten Stellenangebote mit Beschäftigungsart, Arbeitsort und einem direkten Link zur vollständigen Anzeige.</p>
${items.length ? items.join("\n") : '<p class="note">Aktuell sind keine Stellenangebote veröffentlicht.</p>'}
</main><footer><div class="wrap">Lina Online Shop · <a href="/datenschutz">Datenschutz</a> · <a href="mailto:lina.soung35@gmail.com">Kontakt</a></div></footer>
</body></html>`;
    return new Response(html, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=120" }
    });
  } catch (error) {
    console.error("Stellenangebote overview failed:", error);
    return new Response("Stellenangebote vorübergehend nicht verfügbar", { status: 503 });
  }
}
