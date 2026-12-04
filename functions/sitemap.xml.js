const SITE = "https://homeworld-jobs.pages.dev";

export async function onRequestGet({ env }) {
  const urls = [
    { loc: SITE + "/", lastmod: null },
    ...["online-angebotsbetreuung", "verkaufsbetreuung-flexibel"].map((slug) => ({
      loc: SITE + "/stellenangebot/" + slug,
      lastmod: null
    }))
  ];

  // Include all approved job pages. Older databases may not yet have updated_at.
  if (env.DB) {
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
        const lastmod = raw ? raw.slice(0, 10) : null;
        urls.push({
          loc: SITE + "/stellenangebot/" + encodeURIComponent(job.id),
          lastmod: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(lastmod || "") ? lastmod : null
        });
      }
    } catch (error) {
      console.error("HOMEWORLD JOBS sitemap database query failed:", error);
    }
  }

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((item) =>
      "<url><loc>" + item.loc + "</loc>" +
      (item.lastmod ? "<lastmod>" + item.lastmod + "</lastmod>" : "") +
      "</url>"
    ).join("") +
    "</urlset>";

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300"
    }
  });
}
