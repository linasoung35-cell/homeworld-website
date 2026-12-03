function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export async function onRequest(context) {
  const response = await context.next();
  const url = new URL(context.request.url);

  // Nur die Startseite um serverseitig sichtbare Anzeigenlinks ergänzen.
  if (url.pathname !== '/' || !context.env.DB || !response.ok) return response;

  try {
    const { results = [] } = await context.env.DB
      .prepare("SELECT id, title, company, location FROM jobs WHERE status = 'approved' ORDER BY created_at DESC LIMIT 100")
      .all();

    if (!results.length) return response;

    const items = results.map((job) =>
      `<li><a href="/stellenangebot/${encodeURIComponent(job.id)}">${esc(job.title)}</a> – ${esc(job.company)} · ${esc(job.location)}</li>`
    ).join('');
    const section = `
      <section class="search-engine-listings" aria-label="Veröffentlichte Anzeigen">
        <h2>Weitere veröffentlichte Stellenanzeigen</h2>
        <ul>${items}</ul>
      </section>`;

    const html = (await response.text()).replace('</main>', section + '</main>');
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    headers.set('content-type', 'text/html; charset=UTF-8');
    headers.set('cache-control', 'public, max-age=60');

    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  } catch (error) {
    // Die eigentliche Website bleibt erreichbar, auch wenn die Datenbank hakt.
    return response;
  }
}