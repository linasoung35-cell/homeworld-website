const title = "Mitarbeiter/in (m/w/d) für digitale Angebots- und Produktpflege – 100 % Homeoffice";
const seoTitle = "Online-Angebotsbetreuung | HOMEWORLD Jobs";
const intro = "Wir suchen zuverlässige Unterstützung für die Betreuung unserer Online-Angebote und die schriftliche Kundenkommunikation. Der Schwerpunkt liegt auf Kundenanfragen, Interessentenbetreuung und der Unterstützung bei der Kauf- und Bestellabwicklung.";
const duties = ["Schriftliche Beantwortung eingehender Kundenanfragen","Betreuung von Interessenten bei Produktfragen","Unterstützung bei Kauf- und Bestellabwicklung","Pflege und Aktualisierung von Online-Angeboten","Weitergabe bereitgestellter Produktinformationen"];
const benefits = ["100 % Homeoffice – deutschlandweit","Flexible Zeiteinteilung, besonders nachmittags und abends","Gut neben einem Hauptberuf ausübbar","Keine Mindeststunden und kein Mindestverkauf","Keine Investitionskosten, Gebühren oder Startkapital","Ein Smartphone mit Internetzugang reicht aus","Keine Telefonate und keine Kaltakquise; Kommunikation schriftlich","Produktinformationen, Bilder und Vorlagen werden gestellt","Versand, Lagerhaltung und Logistik übernehmen wir"];
const fee = "1.500 € monatliches Pauschalhonorar plus 10 % Provision für jeden erfolgreich vermittelten Verkauf.";
const schema = {"@context":"https://schema.org","@type":"JobPosting","title":"Mitarbeiter/in (m/w/d) für digitale Angebots- und Produktpflege – 100 % Homeoffice","description":"Wir suchen zuverlässige Unterstützung für die Betreuung unserer Online-Angebote und die schriftliche Kundenkommunikation. Der Schwerpunkt liegt auf Kundenanfragen, Interessentenbetreuung und der Unterstützung bei der Kauf- und Bestellabwicklung. Schriftliche Beantwortung eingehender Kundenanfragen. Betreuung von Interessenten bei Produktfragen. Unterstützung bei Kauf- und Bestellabwicklung. Pflege und Aktualisierung von Online-Angeboten. Weitergabe bereitgestellter Produktinformationen. 100 % Homeoffice – deutschlandweit. Flexible Zeiteinteilung, besonders nachmittags und abends. Gut neben einem Hauptberuf ausübbar. Keine Mindeststunden und kein Mindestverkauf. Keine Investitionskosten, Gebühren oder Startkapital. Ein Smartphone mit Internetzugang reicht aus. Keine Telefonate und keine Kaltakquise; Kommunikation schriftlich. Produktinformationen, Bilder und Vorlagen werden gestellt. Versand, Lagerhaltung und Logistik übernehmen wir. Vergütung: 1.500 € monatliches Pauschalhonorar plus 10 % Provision für jeden erfolgreich vermittelten Verkauf. Selbstständige Tätigkeit auf Honorarbasis.","datePosted":"2026-12-03","validThrough":"2027-06-03","employmentType":"CONTRACTOR","hiringOrganization":{"@type":"Organization","name":"Lina Online Shop"},"jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"Germany"},"url":"https://homeworld-jobs.pages.dev/stellenangebot/online-angebotsbetreuung"};
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function onRequestGet() {
  const list = items => items.map(item => '<li>' + esc(item) + '</li>').join('');
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow"><title>${esc(seoTitle)}</title>
<meta name="description" content="${esc(intro.slice(0,155))}">
<link rel="canonical" href="https://homeworld-jobs.pages.dev/stellenangebot/online-angebotsbetreuung">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
<style>body{font:16px/1.7 system-ui,sans-serif;margin:0;padding:24px;color:#242424;background:#f7f7f7}main{max-width:850px;margin:30px auto;background:#fff;padding:28px;border:1px solid #ddd;border-radius:14px}h1{line-height:1.25}h2{margin-top:28px}li{margin:6px 0}.meta{color:#555}.fee{font-size:1.08rem;font-weight:700}.apply-btn{display:inline-block;background:#d8b46a;color:#17130a;padding:12px 20px;text-decoration:none;border-radius:5px;font-weight:700}</style></head>
<body><main><p><a href="/">← Zur Startseite</a></p><p class="meta">100 % Homeoffice · Deutschlandweit · Selbstständige Tätigkeit auf Honorarbasis</p>
<h1>${esc(title)}</h1><p>${esc(intro)}</p>
<h2>Deine Aufgaben</h2><ul>${list(duties)}</ul>
<h2>Das bieten wir</h2><ul>${list(benefits)}</ul>
<h2>Vergütung</h2><p class="fee">${esc(fee)}</p>
<p></p>
<p>Interesse? Senden Sie Ihre Bewerbung bitte über den folgenden Kontaktweg:</p><p><a class="apply-btn" href="mailto:info@homeworld.aclclouds.online?subject=Bewerbung%3A%20Online-Angebotsbetreuung">Jetzt bewerben</a></p>
</main><div id="job-view-counter" style="margin-top:24px;padding-top:12px;border-top:1px solid #ddd;color:#666;font-size:14px">Aufrufe: <span>…</span></div><script>(async()=>{try{const r=await fetch('/api/visitor-count?page=online-angebotsbetreuung',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();document.querySelector('#job-view-counter span').textContent=Number(d.count).toLocaleString('de-DE')}catch(e){document.querySelector('#job-view-counter span').textContent='–'}})();</script></body></html>`;
  return new Response(html, {headers:{'content-type':'text/html; charset=utf-8','cache-control':'public, max-age=300','x-content-type-options':'nosniff'}});
}
