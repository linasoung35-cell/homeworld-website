const SITE = "https://homeworld-jobs.pages.dev";

export async function onRequestGet({ env }) {
  const urls = [{loc:SITE + "/",lastmod:null}, ...["online-angebotsbetreuung", "verkaufsbetreuung-flexibel"].map(slug => ({loc:SITE + "/stellenangebot/" + slug,lastmod:null}))];

  // Keep the sitemap valid even if the D1 binding is temporarily unavailable.
  // When D1 is connected, include every approved job detail page.
  if (env.DB) {
    try {
      const { results = [] } = await env.DB
        .prepare("SELECT id, created_at, updated_at FROM jobs WHERE status = 'approved' ORDER BY created_at DESC")
        .all();

      for (const job of results) {
        const raw=String(job.updated_at||job.created_at||'');
        const lastmod=raw?raw.slice(0,10):null;
        urls.push({loc:SITE + "/stellenangebot/" + encodeURIComponent(job.id),lastmod:/^\\d{4}-\\d{2}-\\d{2}$/.test(lastmod||'')?lastmod:null});
      }
    } catch (error) {
      // The homepage remains a valid sitemap entry if the jobs table is not ready.
    }
  }

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((item) => '<url><loc>' + item.loc + '</loc>' + (item.lastmod ? '<lastmod>' + item.lastmod + '</lastmod>' : '') + '</url>').join('') +
    '</urlset>';

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=300"
    }
  });
}
