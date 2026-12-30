import { ensureSchema } from "./_lib/db.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

const plain = value => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const schemaEmploymentType = value => {
  const type = String(value || "").toLowerCase();
  if (/vollzeit|full[ -]?time/.test(type)) return "FULL_TIME";
  if (/freie mitarbeit|freiberuf|freelance|selbstständig|selbststaendig|contractor/.test(type)) return "CONTRACTOR";
  if (/ausbildung|praktikum|internship/.test(type)) return "INTERN";
  if (/minijob|teilzeit|part[ -]?time/.test(type)) return "PART_TIME";
  if (/befristet|temporary/.test(type)) return "TEMPORARY";
  return "OTHER";
};

const dateOnly = value => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const normalized = String(value).replace(" ", "T");
  const parsed = new Date(normalized.endsWith("Z") ? normalized : normalized + "Z");
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString().slice(0, 10) : parsed.toISOString().slice(0, 10);
};

const page = (job, url) => {
  const title = String(job.title || "Stellenangebot").trim();
  const seoTitleBase = title.split(/\s+/).reduce((acc, word) => {
    const next = [acc, word].filter(Boolean).join(" ");
    return next.length <= 39 ? next : acc;
  }, "");
  const seoTitle = (seoTitleBase || title.slice(0, 39)) + " | Lina Online Shop";
  const description = plain(job.description);
  const metaDescription = (description || title).slice(0, 155);
  const posted = dateOnly(job.created_at);
  const modified = dateOnly(job.updated_at || job.created_at);
  const amountText = String(job.salary || "");
  const amountMatch = amountText.match(/[0-9][0-9.,]*/);
  const normalizedAmount = amountMatch
    ? amountMatch[0].replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".")
    : "";
  const amount = normalizedAmount ? Number(normalizedAmount) : NaN;
  const schema = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title,
    description: description || title,
    datePosted: posted,
    dateModified: modified,
    employmentType: schemaEmploymentType(job.employment_type),
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url
    },
    directApply: true,
    hiringOrganization: {
      "@type": "Organization",
      name: "Lina Online Shop",
      sameAs: "https://lina-online-shop-stellenportal.pages.dev/"
    },
    jobLocationType: "TELECOMMUTE",
    applicantLocationRequirements: {
      "@type": "Country",
      name: "Germany"
    },
    identifier: {
      "@type": "PropertyValue",
      name: "Lina Online Shop",
      value: String(job.id)
    }
  };
  if (Number.isFinite(amount) && amount > 0) {
    schema.baseSalary = {
      "@type": "MonetaryAmount",
      currency: "EUR",
      value: {
        "@type": "QuantitativeValue",
        value: amount,
        unitText: "MONTH"
      }
    };
  }
  const jsonLd = JSON.stringify(schema).replace(/</g, "\\u003c");
  const facts = [job.location, job.employment_type, job.salary].filter(Boolean)
    .map(value => '<span class="fact">' + esc(value) + '</span>').join("");
  const body = esc(job.description).replace(/\r?\n/g, "<br>");
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(metaDescription)}">
<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="index,follow">
<meta name="googlebot" content="index,follow">
<script type="application/ld+json">${jsonLd}</script>
<style>
:root{--bg:#090909;--panel:#151515;--gold:#c9a45c;--gold2:#ead29b;--text:#f7f4ed;--muted:#c3bdb1;--line:rgba(201,164,92,.3)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.65 Arial,Helvetica,sans-serif}
a{color:var(--gold2)}.wrap{width:min(900px,calc(100% - 36px));margin:auto}
header{border-bottom:1px solid var(--line);padding:22px 0}.brand{font-weight:700;letter-spacing:.16em;font-size:22px}.brand span{color:var(--gold)}
main{padding:54px 0 70px}.eyebrow{color:var(--gold2);font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:bold}
h1{font-size:clamp(32px,6vw,52px);line-height:1.12;margin:14px 0 18px;letter-spacing:-.03em}
.lead{font-size:19px;color:var(--muted);max-width:760px;white-space:normal}
.facts{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0}.fact{border:1px solid var(--line);background:var(--panel);padding:9px 13px;border-radius:4px;color:var(--gold2);font-size:14px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:26px;margin:24px 0}
h2{font-size:23px;margin:0 0 12px;color:var(--gold2)}p{color:var(--muted)}
.apply{display:inline-block;background:var(--gold);color:#100e09;text-decoration:none;padding:14px 22px;border-radius:3px;font-weight:bold}
.small{font-size:13px;color:#9e978a}footer{border-top:1px solid var(--line);padding:24px 0;color:#9e978a;font-size:13px}
</style>
</head>
<body>
<header><div class="wrap"><a class="brand" href="/" style="color:inherit;text-decoration:none">Lina <span>Online Shop</span></a></div></header>
<main class="wrap">
<div class="eyebrow">Karriere bei Lina Online Shop · Deutschlandweit</div>
<h1>${esc(title)}</h1>
<p class="lead">${body}</p>
<div class="facts">${facts}</div>
<section class="card">
<h2>Interesse?</h2>
<p>Wir freuen uns auf Ihre Nachricht. Bitte stellen Sie sich kurz vor und teilen Sie uns mit, warum die Tätigkeit für Sie interessant ist.</p>
<p><a class="apply" href="mailto:lina.soung35@gmail.com?subject=${encodeURIComponent("Bewerbung – " + title)}">Jetzt per E-Mail bewerben</a></p>
<p class="small">Arbeitgeber: Lina Online Shop · Deutschland · 100 % Remote</p>
</section>
</main>
<footer><div class="wrap"><a href="/">Lina Online Shop</a> · <a href="mailto:lina.soung35@gmail.com">Kontakt</a> · <a href="/datenschutz.html">Datenschutz</a></div></footer>
</body></html>`;
};

export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (!env.DB) return new Response("Database unavailable", { status: 503 });
  await ensureSchema(env.DB);
  const requestUrl = new URL(request.url);
  let id = requestUrl.searchParams.get("id");
  if (!id) {
    const first = await env.DB.prepare("SELECT id FROM listings WHERE status = 'published' ORDER BY created_at DESC, id DESC LIMIT 1").first();
    if (!first) return new Response("Stellenangebot nicht gefunden", { status: 404 });
    id = String(first.id);
  }
  if (!/^\d+$/.test(id)) return new Response("Stellenangebot nicht gefunden", { status: 404 });
  const job = await env.DB.prepare("SELECT * FROM listings WHERE id = ? AND status = 'published'").bind(id).first();
  if (!job) return new Response("Stellenangebot nicht gefunden", { status: 404 });
  const canonical = requestUrl.origin + "/stellenangebot?id=" + encodeURIComponent(job.id);
  const html = page(job, canonical);
  return new Response(request.method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "index, follow"
    }
  });
}
