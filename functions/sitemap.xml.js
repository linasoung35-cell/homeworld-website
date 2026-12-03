const SITE = "https://homeworld-jobs.pages.dev";

export async function onRequestGet({ env }) {
  const urls = [SITE + "/", ...["online-angebotsbetreuung", "verkaufsbetreuung-flexibel"].map(slug => SITE + "/stellenangebot/" + slug)];

  // Keep the sitemap valid even if the D1 binding is temporarily unavailable.
  // When D1 is connected, include every approved job detail page.
  if (env.DB) {
    try {
      const { results = [] } = await env.DB
        .prepare("SELECT id FROM jobs WHERE status = 'approved' ORDER BY created_at DESC")
        .all();

      for (const job of results) {
        urls.push(SITE + "/stellenangebot/" + encodeURIComponent(job.id));
      }
    } catch (error) {
      // The homepage remains a valid sitemap entry if the jobs table is not ready.
    }
  }

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((url) => '<url><loc>' + url + '</loc></url>').join('') +
    '</urlset>';

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300"
    }
  });
}
