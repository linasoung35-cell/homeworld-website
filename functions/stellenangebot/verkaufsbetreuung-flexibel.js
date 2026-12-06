const title = "Mitarbeiter/in (m/w/d) für schriftliche Kundenbetreuung und Bestellabwicklung – 100 % Homeoffice";
const intro = "Für unseren Online-Vertrieb suchen wir Unterstützung bei der schriftlichen Betreuung von Kaufinteressenten und der zuverlässigen Abwicklung von Kaufanfragen und Bestellungen. Es geht hauptsächlich um Kundenservice und Organisation – nicht um Telefonverkauf.";
const duties = ["Schriftliche Beantwortung von Kundenanfragen","Begleitung von Interessenten bei Fragen zu Produkten","Unterstützung bei Bestellungen und Kaufabwicklung","Nachverfolgung offener Anfragen und Bestellschritte","Aktualisierung vorhandener Online-Angebote"];
const benefits = ["100 % Homeoffice – vollständig von zu Hause","Freie und flexible Zeiteinteilung, bevorzugt nachmittags bis abends","Als Nebentätigkeit neben dem Hauptberuf möglich","Keine Mindeststunden, keine festen Schichten","Kein Mindestverkauf und keine vorgeschriebenen Verkaufszahlen","Keine Investitionskosten und kein Startkapital","Smartphone und Internet reichen aus","Keine Telefonate, keine Kaltakquise","Wir stellen Produktinformationen, Bilder und Vorlagen bereit","Versand und Logistik werden vollständig übernommen"];
const fee = "1.500 € monatliches Pauschalhonorar plus 10 % Provision pro erfolgreich vermitteltem Artikel.";
const schema = {"@context":"https://schema.org","@type":"JobPosting","title":"Mitarbeiter/in (m/w/d) für schriftliche Kundenbetreuung und Bestellabwicklung – 100 % Homeoffice","description":"Für unseren Online-Vertrieb suchen wir Unterstützung bei der schriftlichen Betreuung von Kaufinteressenten und der zuverlässigen Abwicklung von Kaufanfragen und Bestellungen. Es geht hauptsächlich um Kundenservice und Organisation – nicht um Telefonverkauf. Schriftliche Beantwortung von Kundenanfragen. Begleitung von Interessenten bei Fragen zu Produkten. Unterstützung bei Bestellungen und Kaufabwicklung. Nachverfolgung offener Anfragen und Bestellschritte. Aktualisierung vorhandener Online-Angebote. 100 % Homeoffice – vollständig von zu Hause. Freie und flexible Zeiteinteilung, bevorzugt nachmittags bis abends. Als Nebentätigkeit neben dem Hauptberuf möglich. Keine Mindeststunden, keine festen Schichten. Kein Mindestverkauf und keine vorgeschriebenen Verkaufszahlen. Keine Investitionskosten und kein Startkapital. Smartphone und Internet reichen aus. Keine Telefonate, keine Kaltakquise. Wir stellen Produktinformationen, Bilder und Vorlagen bereit. Versand und Logistik werden vollständig übernommen. Vergütung: 1.500 € monatliches Pauschalhonorar plus 10 % Provision pro erfolgreich vermitteltem Artikel. Selbstständige Tätigkeit auf Honorarbasis.","datePosted":"2026-12-03","validThrough":"2027-06-03","employmentType":"CONTRACTOR","hiringOrganization":{"@type":"Organization","name":"Homeworld GmbH"},"jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"Germany"},"url":"https://homeworld-jobs.pages.dev/stellenangebot/verkaufsbetreuung-flexibel"};
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function onRequestGet() {
  const list = items => items.map(item => '<li>' + esc(item) + '</li>').join('');
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow"><title>${esc(title)}</title>
<meta name="description" content="${esc(intro.slice(0,155))}">
<link rel="canonical" href="https://homeworld-jobs.pages.dev/stellenangebot/verkaufsbetreuung-flexibel">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<style>body{font:16px/1.7 system-ui,sans-serif;margin:0;padding:24px;color:#242424;background:#f7f7f7}main{max-width:850px;margin:30px auto;background:#fff;padding:28px;border:1px solid #ddd;border-radius:14px}h1{line-height:1.25}h2{margin-top:28px}li{margin:6px 0}.meta{color:#555}.fee{font-size:1.08rem;font-weight:700}</style></head>
<body><main><p><a href="/">← Zur Startseite</a></p><p class="meta">100 % Homeoffice · Deutschlandweit · Selbstständige Tätigkeit auf Honorarbasis</p>
<h1>${esc(title)}</h1><p>${esc(intro)}</p>
<h2>Deine Aufgaben</h2><ul>${list(duties)}</ul>
<h2>Das bieten wir</h2><ul>${list(benefits)}</ul>
<h2>Vergütung</h2><p class="fee">${esc(fee)}</p>
<p></p>
<p>Interesse? Nutze bitte die Kontaktmöglichkeit auf unserer Website.</p>
</main><div id="job-view-counter" style="margin-top:24px;padding-top:12px;border-top:1px solid #ddd;color:#666;font-size:14px">Aufrufe: <span>…</span></div><script>(async()=>{try{const r=await fetch('/api/visitor-count?page=verkaufsbetreuung-flexibel',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();document.querySelector('#job-view-counter span').textContent=Number(d.count).toLocaleString('de-DE')}catch(e){document.querySelector('#job-view-counter span').textContent='–'}})();</script></body></html>`;
  return new Response(html, {headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300','x-content-type-options':'nosniff'}});
}
