import {isAdmin} from "../../_lib/auth.js";
import {notifyIndexNow} from "../../_lib/indexnow.js";
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const SITE="https://homeworld-jobs.pages.dev";
async function auth(c){return await isAdmin(c.request,c.env.SESSION_SECRET);}
export async function onRequestGet(c){if(!await auth(c))return json({error:"Nicht angemeldet."},401);if(!c.env.DB)return json({error:"Datenbank nicht verbunden."},503);await c.env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();const {results}=await c.env.DB.prepare("SELECT j.*,COALESCE(v.views,0) AS views FROM jobs j LEFT JOIN job_page_views v ON v.page_key='job:' || j.id ORDER BY CASE j.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,j.created_at DESC").all();return json({jobs:results||[]});}
export async function onRequestPatch(c){
  if(!await auth(c))return json({error:"Nicht angemeldet."},401);
  try{
    const b=await c.request.json();
    if(!Number.isInteger(Number(b.id)))return json({error:"Ungültige Anzeigen-ID."},400);
    const allowed=["pending","approved","rejected"];
    if(b.status&&!allowed.includes(b.status))return json({error:"Ungültiger Status."},400);
    const before=await c.env.DB.prepare("SELECT status FROM jobs WHERE id=?").bind(Number(b.id)).first();
    if(b.refresh===true){
      try{await c.env.DB.prepare("ALTER TABLE jobs ADD COLUMN updated_at TEXT").run();}catch(e){}
      if(before?.status!=="approved")return json({error:"Nur freigegebene Anzeigen können aktualisiert werden."},400);
      await c.env.DB.prepare("UPDATE jobs SET updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(Number(b.id)).run();
      await notifyIndexNow([SITE+"/stellenangebot/"+Number(b.id)],c.env,"URL_UPDATED");
      return json({ok:true});
    }
    await c.env.DB.prepare("UPDATE jobs SET status=COALESCE(?,status),title=COALESCE(?,title),company=COALESCE(?,company),location=COALESCE(?,location),employment_type=COALESCE(?,employment_type),workplace=COALESCE(?,workplace),description=COALESCE(?,description),apply_email=COALESCE(?,apply_email),apply_url=COALESCE(?,apply_url) WHERE id=?").bind(b.status||null,b.title?.trim()||null,b.company?.trim()||null,b.location?.trim()||null,b.employmentType||null,b.workplace||null,b.description?.trim()||null,b.email?.trim()||null,b.applyUrl?.trim()||null,Number(b.id)).run();
    const isApproved = b.status ? b.status === "approved" : before?.status === "approved";
    if(before && isApproved){
      await notifyIndexNow([SITE+"/stellenangebot/"+Number(b.id)], c.env, "URL_UPDATED");
    }
    return json({ok:true});
  }catch(error){console.error("Admin job update failed:",error);return json({error:"Änderung konnte nicht gespeichert werden."},400);}
}
export async function onRequestDelete(c){
  if(!await auth(c))return json({error:"Nicht angemeldet."},401);
  const id=Number(new URL(c.request.url).searchParams.get("id"));
  if(!Number.isInteger(id)||id<1)return json({error:"Ungültige Anzeigen-ID."},400);
  const before=await c.env.DB.prepare("SELECT status FROM jobs WHERE id=?").bind(id).first();
  await c.env.DB.prepare("DELETE FROM jobs WHERE id=?").bind(id).run();
  if(before?.status==="approved")await notifyIndexNow([SITE+"/stellenangebot/"+id], c.env, "URL_DELETED");
  return json({ok:true});
}
