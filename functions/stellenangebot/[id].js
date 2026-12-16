const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isoDate=value=>{
  if(!value)return undefined;
  const raw=String(value).trim();
  const normalized=raw.includes("T")?raw:raw.replace(" ","T");
  const parsed=new Date(/[zZ]|[+-]\d\d:\d\d$/.test(normalized)?normalized:normalized+"Z");
  return Number.isNaN(parsed.getTime())?undefined:parsed.toISOString();
};
const descriptionHtml=value=>{
  const lines=String(value??"").replace(/\r/g,"").split("\n").map(line=>line.trim()).filter(Boolean);
  let html="",list=[];
  const flush=()=>{if(list.length){html+="<ul>"+list.map(item=>"<li>"+esc(item)+"</li>").join("")+"</ul>";list=[];}};
  for(const line of lines){
    if(/^[-•]\s+/.test(line)){list.push(line.replace(/^[-•]\s+/,""));continue;}
    flush();
    if(/:$/.test(line)&&line.length<90) html+="<h2>"+esc(line.replace(/:$/,""))+"</h2>";
    else html+="<p>"+esc(line)+"</p>";
  }
  flush();
  return html||"<p>Weitere Informationen zur Stelle erhältst du über den Bewerbungsweg.</p>";
};
export async function onRequestGet({request,params,env}) {
  if(!env.DB)return new Response("Datenbank nicht verbunden",{status:503});
  const id=Number(params.id);
  if(!Number.isInteger(id)||id<1)return new Response("Nicht gefunden",{status:404});
  const j=await env.DB.prepare("SELECT * FROM jobs WHERE id=? AND status='approved'").bind(id).first();
  if(!j)return new Response("Stellenangebot nicht gefunden",{status:404});

  const title=String(j.title||"Stellenangebot").trim();
  const company=String(j.company||"HOMEWORLD JOBS").trim();
  const location=String(j.location||"Deutschlandweit").trim();
  const employment=String(j.employment_type||"Beschäftigungsart nach Vereinbarung").trim();
  const workplace=String(j.workplace||"").trim();
  const origin=new URL(request.url).origin;
  const canonical=origin+"/stellenangebot/"+id;
  const rawShortTitle=title.replace(/^Mitarbeiter\/in\s*\(m\/w\/d\)\s*/i,"").trim();
  const cutTitle=rawShortTitle.slice(0,42);
  const shortTitle=(cutTitle.length<rawShortTitle.length?cutTitle.slice(0,Math.max(1,cutTitle.lastIndexOf(" "))):cutTitle).trim();
  const seoTitle=(shortTitle||rawShortTitle.slice(0,42))+" | HOMEWORLD JOBS";
  const description=String(j.description||"").replace(/\s+/g," ").trim();
  const metaDescription=(description||title+" bei "+company+" – Stellenangebot auf HOMEWORLD JOBS.").slice(0,155);
  const created=isoDate(j.created_at);
  const modified=isoDate(j.updated_at);
  const contractor=/freie Mitarbeit|freiberuf|selbstständig|selbststaendig|honorar|freelance/i.test([title,description].join(" "));
  const employmentType=contractor?"CONTRACTOR":employment==="Vollzeit"?"FULL_TIME":employment==="Teilzeit"?"PART_TIME":employment==="Minijob"?"PART_TIME":employment==="Praktikum"?"INTERN":employment==="Ausbildung"?"INTERN":"OTHER";
  const remote=/homeoffice|remote/i.test(workplace);
  const schema={
    "@context":"https://schema.org",
    "@type":"JobPosting",
    "title":title,
    "description":description,
    ...(created?{"datePosted":created}:{}),
    ...(modified?{"dateModified":modified}:{}),
    "employmentType":employmentType,
    "hiringOrganization":{"@type":"Organization","name":company},
    "identifier":{"@type":"PropertyValue","name":company,"value":String(id)},
    "url":canonical,
    "mainEntityOfPage":{"@type":"WebPage","@id":canonical},
    "directApply":Boolean(j.apply_url||j.apply_email),
    ...(remote?{
      "jobLocationType":"TELECOMMUTE",
      "applicantLocationRequirements":{"@type":"Country","name":"Germany"}
    }:{
      "jobLocation":{"@type":"Place","address":{"@type":"PostalAddress","addressLocality":location,"addressCountry":"DE"}}
    })
  };
  const apply=j.apply_url|| (j.apply_email?"mailto:"+j.apply_email+"?subject="+encodeURIComponent("Bewerbung: "+title):"mailto:info@homeworld.aclclouds.online?subject="+encodeURIComponent("Bewerbung: "+title));
  const html=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(seoTitle)}</title><meta name="description" content="${esc(metaDescription)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g,"\\u003c")}</script>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b0c0f;color:#f7f5ef;font:16px/1.7 Arial,sans-serif}
.wrap{max-width:900px;margin:36px auto;padding:20px}.crumb{margin:0 0 18px;font-size:14px}.crumb a,.more a{color:#d8b46a}
.card{background:#151820;border:1px solid #343947;border-radius:12px;padding:clamp(22px,4vw,36px)}
h1{font-size:clamp(27px,4vw,38px);line-height:1.2;margin:0 0 16px}h2{font-size:20px;margin:26px 0 8px;color:#f7f5ef}
.meta{color:#b7bdc8;margin:5px 0}.facts{display:flex;flex-wrap:wrap;gap:8px 18px;padding:14px 0;border-top:1px solid #343947;border-bottom:1px solid #343947;margin:18px 0}
.facts span{color:#d5d9e0}.description p{white-space:pre-wrap;color:#d4d7de}.description li{margin:6px 0;color:#d4d7de}
.btn{display:inline-block;background:#d8b46a;color:#17130a;padding:12px 20px;text-decoration:none;border-radius:5px;font-weight:bold;margin-top:12px}
.more{margin-top:22px;padding-top:16px;border-top:1px solid #343947}.more a{margin-right:18px}
</style></head><body><main class="wrap">
<p class="crumb"><a href="/">HOMEWORLD JOBS</a> › Stellenangebot</p>
<article class="card">
<h1>${esc(title)}</h1>
<p class="meta">${esc(company)} · ${esc(location)}</p>
<div class="facts"><span>Beschäftigung: ${esc(employment)}</span><span>Arbeitsmodell: ${esc(workplace||"Nach Vereinbarung")}</span></div>
${modified?'<p class="meta">Zuletzt aktualisiert: '+new Date(modified).toLocaleDateString('de-DE')+'</p>':''}
<section class="description" aria-label="Stellenbeschreibung">${descriptionHtml(j.description)}</section>
<p><a class="btn" href="${esc(apply)}">Jetzt bewerben</a></p>
<p class="meta">Aufrufe dieser Anzeige: <strong id="jobViewCount">…</strong></p>
<nav class="more" aria-label="Weitere Navigation"><a href="/#stellenangebote">Alle Stellenangebote ansehen</a><a href="/">Zur Startseite</a></nav>
</article></main>
<script>(async()=>{const el=document.getElementById('jobViewCount');try{const r=await fetch('/api/visitor-count?jobId=${id}',{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();el.textContent=Number(d.count).toLocaleString('de-DE')}catch(e){el.textContent='–'}})();</script>
</body></html>`;
  return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=300","x-content-type-options":"nosniff"}});
}
