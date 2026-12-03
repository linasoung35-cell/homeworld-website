function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
const staticJobs = [
  { title: 'Mitarbeiter/in (m/w/d) für Online-Angebotsbetreuung – 100 % Homeoffice', url: '/stellenangebot/online-angebotsbetreuung' },
  { title: 'Mitarbeiter/in (m/w/d) für Verkaufsbetreuung – 100 % Homeoffice', url: '/stellenangebot/verkaufsbetreuung-flexibel' }
];
export async function onRequest(context) {
  const response = await context.next();
  const url = new URL(context.request.url);
  if (url.pathname !== '/' || !response.ok) return response;
  const items = staticJobs.map(job => '<li><a href="' + job.url + '">' + esc(job.title) + '</a></li>');
  if (context.env.DB) {
    try {
      const { results = [] } = await context.env.DB.prepare("SELECT id, title, company, location FROM jobs WHERE status = 'approved' ORDER BY created_at DESC LIMIT 100").all();
      for (const job of results) {
        items.push('<li><a href="/stellenangebot/' + encodeURIComponent(job.id) + '">' + esc(job.title) + '</a> – ${esc(job.company)} · ${esc(job.location)}</li>');
      }
    } catch (error) {
      // Static listings remain available if the database is temporarily unavailable.
    }
  }
  const section = '<section class="search-engine-listings" aria-label="Veröffentlichte Anzeigen"><h2>Weitere veröffentlichte Stellenanzeigen</h2><ul>' + items.join('') + '</ul></section>';
  const html = (await response.text()).replace('</main>', section + '</main>');
  const headers = new Headers(response.headers);
  headers.delete('content-length'); headers.delete('content-encoding'); headers.delete('etag');
  headers.set('content-type', 'text/html; charset=UTF-8');
  headers.set('cache-control', 'public, max-age=60');
  return new Response(html, {status: response.status, statusText: response.statusText, headers});
}