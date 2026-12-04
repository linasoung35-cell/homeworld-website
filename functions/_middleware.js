function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
const staticJobs = [
  { title: 'Mitarbeiter/in (m/w/d) für Online-Angebotsbetreuung – 100 % Homeoffice', url: '/stellenangebot/online-angebotsbetreuung' },
  { title: 'Mitarbeiter/in (m/w/d) für Verkaufsbetreuung – 100 % Homeoffice', url: '/stellenangebot/verkaufsbetreuung-flexibel' }
];
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname === '/api/visitor-count' && context.request.method === 'GET') {
    const page = url.searchParams.get('page');
    const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
    const jobId = url.searchParams.get('jobId');
    const pageKey = jobId && Number.isInteger(Number(jobId)) && Number(jobId)>0 ? 'job:' + Number(jobId) : (['online-angebotsbetreuung','verkaufsbetreuung-flexibel'].includes(page) ? page : (page === 'home' ? 'home' : null));
    if (!pageKey) return json({error:'Ungültige Anzeige.'},400);
    if (!context.env.DB) return json({error:'Datenbankbindung DB fehlt.'},503);
    try {
      await context.env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();
      const row = await context.env.DB.prepare("INSERT INTO job_page_views (page_key,views) VALUES (?,1) ON CONFLICT(page_key) DO UPDATE SET views=views+1 RETURNING views").bind(pageKey).first();
      return json({count:row?.views||0});
    } catch (error) { return json({error:'Zähler derzeit nicht verfügbar.'},503); }
  }
  const response = await context.next();
  if (url.pathname !== '/' || !response.ok) return response;
  const items = staticJobs.map(job => '<li><a href="' + job.url + '">' + esc(job.title) + '</a></li>');
  if (context.env.DB) {
    try {
      await context.env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();
      const { results = [] } = await context.env.DB.prepare("SELECT j.id, j.title, j.company, j.location, COALESCE(v.views,0) AS views FROM jobs j LEFT JOIN job_page_views v ON v.page_key = 'job:' || j.id WHERE j.status = 'approved' ORDER BY j.created_at DESC LIMIT 100").all();
      for (const job of results) {
        items.push('<li><a href="/stellenangebot/' + encodeURIComponent(job.id) + '">' + esc(job.title) + '</a> – ' + esc(job.company) + ' · ' + esc(job.location) + ' · Aufrufe: ' + Number(job.views || 0).toLocaleString('de-DE') + '</li>');
      }
    } catch (error) {
      // Static listings remain available if the database is temporarily unavailable.
    }
  }
  const section = '<section class="search-engine-listings" aria-label="Veröffentlichte Anzeigen"><h2>Weitere veröffentlichte Stellenanzeigen</h2><ul>' + items.join('') + '</ul></section>';
  const originalHtml = await response.text();
  const cleanedHtml = originalHtml
    .replace(/<li\b[^>]*>[\s\S]*?\$\{esc\(job\.(?:company|location)\)\}[\s\S]*?<\/li>/gi, '')
    .replace(/<section class="search-engine-listings"[\s\S]*?<\/section>/gi, '')
    .replace(/<section\b[^>]*>[\s\S]*?<h2[^>]*>Weitere veröffentlichte Stellenanzeigen<\/h2>[\s\S]*?<\/section>/gi, '');
  const html = cleanedHtml.replace('</main>', section + '</main>');
  const headers = new Headers(response.headers);
  headers.delete('content-length'); headers.delete('content-encoding'); headers.delete('etag');
  headers.set('content-type', 'text/html; charset=UTF-8');
  headers.set('cache-control', 'no-store');
  return new Response(html, {status: response.status, statusText: response.statusText, headers});
}