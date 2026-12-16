const SITE = "https://homeworld-jobs.pages.dev";

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
}[c]));

function buildXml(items, approvedCount = 0) {
  const unique = [...new Map(items.map((item) => [item.loc, item])).values()];
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `<!-- approved-job-count:${approvedCount} -->\n` +
    unique.map((item) =>
      "  <url><loc>" + esc(item.loc) + "</loc>" +
      (item.lastmod ? "<lastmod>" + item.lastmod + "</lastmod>" : "") +
      "<changefreq>weekly</changefreq>" +
      "<priority>" + item.priority + "</priority></url>"
    ).join("\n") +
    "\n</urlset>"
  );
}

function baseUrls() {
  return [
    { loc: SITE + "/", lastmod: null, priority: "1.0" },
    { loc: SITE + "/stellenangebote", lastmod: null, priority: "0.9" },
    ...["online-angebotsbetreuung", "verkaufsbetreuung-flexibel"].map((slug) => ({
      loc: SITE + "/stellenangebot/" + slug,
      lastmod: null,
      priority: "0.8"
    }))
  ];
}

function xmlResponse(xml, fallback = false) {
  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": fallback ? "no-store" : "public, max-age=300",
      ...(fallback ? { "x-sitemap-fallback": "database-unavailable" } : {})
    }
  });
}

export async function onRequestGet({ env }) {
  const urls = baseUrls();

  if (!env.DB) {
    console.error("HOMEWORLD JOBS sitemap: D1 binding DB is unavailable; serving fallback sitemap.");
    return xmlResponse(buildXml(urls), true);
  }

  try {
    const { results: columns = [] } = await env.DB
      .prepare("PRAGMA table_info(jobs)")
      .all();
    const hasUpdatedAt = columns.some((column) => column.name === "updated_at");
    const dateColumn = hasUpdatedAt ? "updated_at" : "created_at";

    const { results = [] } = await env.DB
      .prepare(`SELECT id, created_at, ${dateColumn} AS sitemap_date
               FROM jobs
               WHERE status = 'approved'
               ORDER BY created_at DESC`)
      .all();

    for (const job of results) {
      const raw = String(job.sitemap_date || job.created_at || "");
      const date = raw.slice(0, 10);
      urls.push({
        loc: SITE + "/stellenangebot/" + encodeURIComponent(job.id),
        lastmod: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) ? date : null,
        priority: "0.8"
      });
    }

    return xmlResponse(buildXml(urls, results.length));
  } catch (error) {
    console.error("HOMEWORLD JOBS sitemap database query failed; serving fallback sitemap:", error);
    return xmlResponse(buildXml(urls), true);
  }
}
