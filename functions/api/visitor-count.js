const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequestGet({request,env}) {
  if(!env.DB) return json({error:"Datenbankbindung DB fehlt."},503);
  const url=new URL(request.url);
  const jobId=url.searchParams.get("jobId");
  const page=url.searchParams.get("page");
  let pageKey=null;
  if(jobId && /^[1-9]\\d*$/.test(jobId)) pageKey="job:"+Number(jobId);
  else if(page==="home") pageKey="home";
  else if(["online-angebotsbetreuung","verkaufsbetreuung-flexibel"].includes(page)) pageKey=page;
  if(!pageKey) return json({error:"Ungültige Anzeige."},400);
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();
    const row=await env.DB.prepare("INSERT INTO job_page_views (page_key,views) VALUES (?,1) ON CONFLICT(page_key) DO UPDATE SET views=views+1 RETURNING views").bind(pageKey).first();
    return json({count:row?.views||0});
  } catch(error) { return json({error:"Zähler derzeit nicht verfügbar."},503); }
}