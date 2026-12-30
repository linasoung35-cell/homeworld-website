const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=value=>{if(!value)return "";const d=new Date(String(value).replace(" ","T")+"Z");return Number.isNaN(d.getTime())?"":d.toLocaleDateString("de-DE");};
export async function onRequestGet({request,env}) {
  const origin=new URL(request.url).origin;
  let jobs=[];
  let fallback=false;
  if(env.DB){
    try{
      const result=await env.DB.prepare("SELECT id,title,company,location,employment_type,workplace,description,created_at FROM jobs WHERE status='approved' ORDER BY created_at DESC").all();
      jobs=result.results||[];
    }catch(error){console.error("HOMEWORLD JOBS listing page database query failed:",error);fallback=true;}
  }else fallback=true;
  const cards=jobs.map(j=>{
    const url="/stellenangebot/"+encodeURIComponent(j.id);
    const summary=String(j.description||"").replace(/\s+/g," ").trim().slice(0,240);
    return '<article class="job"><h2><a href="'+url+'">'+esc(j.title)+'</a></h2><p class="meta">'+esc('Homeworld Jobs')+' · '+esc(j.location)+'</p><p class="meta">'+esc(j.employment_type)+' · '+esc(j.workplace)+'</p>'+(summary?'<p>'+esc(summary)+(summary.length>=240?'…':'')+'</p>':'')+'<p><a class="more" href="'+url+'">Stellenanzeige ansehen →</a></p></article>';
  }).join("\n");
  const fixedLinks=[
    '<li><a href="/stellenangebot/online-angebotsbetreuung">Online-Angebotsbetreuung</a></li>',
    '<li><a href="/stellenangebot/verkaufsbetreuung-flexibel">Flexible Verkaufsbetreuung</a></li>'
  ].join("");
  const content=(jobs.length?cards:'<p>Aktuell sind keine Stellenanzeigen in der Datenbank abrufbar.</p>')+'<section class="fixed-jobs"><h2>Weitere Stellenangebote</h2><ul>'+fixedLinks+'</ul></section>';
  const html='<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alle Stellenangebote in Deutschland | HOMEWORLD JOBS</title><meta name="description" content="Alle aktuell veröffentlichten Stellenangebote bei HOMEWORLD JOBS. Jobs deutschlandweit finden und direkt beim Arbeitgeber bewerben."><meta name="robots" content="index,follow"><link rel="canonical" href="'+origin+'/stellenangebote"><style>body{margin:0;background:#0b0c0f;color:#f7f5ef;font:16px/1.65 Arial,sans-serif}.wrap{max-width:900px;margin:32px auto;padding:20px}a{color:#d8b46a}h1{font-size:clamp(28px,4vw,40px)}.job{background:#151820;border:1px solid #343947;border-radius:10px;padding:20px;margin:14px 0}.job h2{font-size:21px;margin:0 0 6px}.meta{color:#b7bdc8;margin:5px 0}.more{font-weight:bold}.top{margin-bottom:20px}</style></head><body><main class="wrap"><p class="top"><a href="/">HOMEWORLD JOBS</a></p><h1>Alle Stellenangebote</h1><p>Entdecke veröffentlichte Stellenangebote aus ganz Deutschland.</p><p><strong>'+jobs.length+' Stellenangebote</strong></p>'+content+'<p><a href="/">Zur Startseite</a></p></main></body></html>';
  return new Response(html,{status:200,headers:{"content-type":"text/html; charset=utf-8","cache-control":"public, max-age=120","x-content-type-options":"nosniff",...(fallback?{"x-listing-fallback":"database-unavailable"}:{})}});
}
