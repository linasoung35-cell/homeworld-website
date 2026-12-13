/* Cloudflare production-branch refresh: 2026-12-13 */
(() => {
 const id = new URLSearchParams(location.search).get('id');
 if (!id) return;
 const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 (async () => {
  try {
   const r = await fetch('/api/listings?id=' + encodeURIComponent(id));
   if (!r.ok) throw new Error('Anzeige nicht gefunden');
   const j = await r.json();
   document.title = j.title + ' | Lina Online Shop';
   const canonical = document.querySelector('link[rel="canonical"]');
   if (canonical) canonical.href = location.origin + '/stellenangebot?id=' + encodeURIComponent(id);
   const desc = document.querySelector('meta[name="description"]');
   if (desc) desc.content = (j.description || '').slice(0, 155);
   let listingViews = 0;
   try {
    const countResponse = await fetch('/api/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listing_id: Number(id) }) });
    if (countResponse.ok) { const countData = await countResponse.json(); listingViews = Number(countData.listing_total || 0); }
   } catch {}
   const main = document.querySelector('main');
   const lines = esc(j.description).replace(/\r?\n/g, '<br>');
   main.innerHTML = '<div class="eyebrow">Karriere bei Lina Online Shop</div>' +
    '<h1>' + esc(j.title) + '</h1><p class="small" id="job-view-count">Aufrufe dieses Stellenangebots: ' + listingViews.toLocaleString('de-DE') + '</p><p class="lead">' + lines + '</p>' +
    '<div class="facts">' + [j.location,j.employment_type,j.salary].filter(Boolean).map(x => '<span class="fact">' + esc(x) + '</span>').join('') + '</div>' +
    '<section class="card"><h2>Interesse?</h2><p>Wir freuen uns auf deine Nachricht. Bitte stelle dich kurz vor und teile uns mit, warum die Tätigkeit für dich interessant ist.</p>' +
    '<p><a class="apply" href="mailto:lina.soung35@gmail.com?subject=' + encodeURIComponent('Bewerbung – ' + j.title) + '">Jetzt per E-Mail bewerben</a></p>' +
    '<p class="small">Arbeitgeber: Lina Online Shop · Deutschland</p></section>';
   const old = document.querySelector('script[type="application/ld+json"]');
   const schema = {"@context":"https://schema.org","@type":"JobPosting","title":j.title,"description":j.description,"datePosted":(j.created_at || new Date().toISOString()).slice(0,10),"employmentType":"PART_TIME","jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"DE"},"hiringOrganization":{"@type":"Organization","name":"Homeworld GmbH","sameAs":location.origin}};
   const amount = Number(String(j.salary || "").match(/[0-9]+(?:[.,][0-9]+)?/)?.[0]?.replace(",", "."));
   if (Number.isFinite(amount) && amount > 0) schema.baseSalary = {"@type":"MonetaryAmount","currency":"EUR","value":{"@type":"QuantitativeValue","value":amount,"unitText":"MONTH"}};
   if (old) old.textContent = JSON.stringify(schema);
  } catch (e) {
   document.querySelector('main').innerHTML = '<h1>Stellenangebot nicht gefunden</h1><p><a href="/">Zur Übersicht</a></p>';
  }
 })();
})();
/* Public listing title cleanup is applied by the API response. */
