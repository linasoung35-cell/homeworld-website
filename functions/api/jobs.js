const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
const portalCompany=value=>{const name=String(value||"").trim();return !name||/^(lina online shop|homeworld jobs)$/i.test(name)?"Homeworld Jobs":name;};
export async function onRequestGet({request,env}) {
  if(!env.DB) return json({error:"Datenbank ist noch nicht verbunden."},503);
  const u=new URL(request.url), q=(u.searchParams.get("q")||"").trim(), loc=(u.searchParams.get("location")||"").trim(), type=(u.searchParams.get("type")||"").trim(), filter=(u.searchParams.get("filter")||"").trim();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();
  let sql="SELECT j.id,j.title,j.company,j.location,j.employment_type,j.workplace,j.description,j.apply_email,j.apply_url,j.created_at,COALESCE(v.views,0) AS views FROM jobs j LEFT JOIN job_page_views v ON v.page_key = 'job:' || j.id WHERE j.status='approved'";
  const args=[];
  if(q){sql+=" AND (title LIKE ? OR company LIKE ? OR description LIKE ?)";const v="%"+q+"%";args.push(v,v,v);}
  if(loc){sql+=" AND location LIKE ?";args.push("%"+loc+"%");}
  if(type){sql+=" AND employment_type=?";args.push(type);}
  if(filter){sql+=" AND (workplace=? OR employment_type=?)";args.push(filter,filter);}
  sql+=" ORDER BY created_at DESC LIMIT 100";
  try{const {results}=await env.DB.prepare(sql).bind(...args).all();const jobs=(results||[]).map(job=>({...job,company:portalCompany(job.company)}));return json({jobs});}catch(e){return json({error:"Stellenangebote konnten nicht geladen werden."},500);}
}
export async function onRequestPost({request,env}) {
  if(!env.DB) return json({error:"Die Datenbank ist noch nicht eingerichtet."},503);
  try{
    const b=await request.json(), required=["title","company","location","employmentType","email","description"];
    for(const k of required) if(typeof b[k]!=="string"||!b[k].trim()) return json({error:"Bitte füllen Sie alle Pflichtfelder aus."},400);
    if(b.consent!==true) return json({error:"Bitte bestätigen Sie die Veröffentlichungsberechtigung."},400);
    if(b.title.length>120||b.company.length>120||b.location.length>120||b.email.length>190||b.description.length<40||b.description.length>10000) return json({error:"Ein oder mehrere Felder haben eine ungültige Länge."},400);
    if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(b.email)) return json({error:"Bitte geben Sie eine gültige E-Mail-Adresse ein."},400);
    if(b.applyUrl&&!/^https:\\/\\//i.test(b.applyUrl)) return json({error:"Bewerbungslinks müssen mit https:// beginnen."},400);
    const result=await env.DB.prepare("INSERT INTO jobs (title,company,location,employment_type,workplace,description,apply_email,apply_url,status,created_at) VALUES (?,?,?,?,?,?,?,?, 'pending',datetime('now'))")
      .bind(b.title.trim(),b.company.trim(),b.location.trim(),b.employmentType,b.workplace||"Vor Ort",b.description.trim(),b.email.trim(),(b.applyUrl||"").trim()).run();
    return json({ok:true,id:result.meta?.last_row_id},201);
  }catch(e){return json({error:"Die Anzeige konnte nicht gespeichert werden."},500);}
}