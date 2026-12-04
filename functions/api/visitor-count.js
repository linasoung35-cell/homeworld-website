const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
export async function onRequestGet({request,env}) {
  if(!env.DB) return json({error:"Datenbank nicht verbunden."},503);
  const url=new URL(request.url);
  const jobId=url.searchParams.get("jobId");
  try {
    if(jobId && /^[1-9]\\d*$/.test(jobId)) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS job_page_views (page_key TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)").run();
      const row=await env.DB.prepare("INSERT INTO job_page_views (page_key,views) VALUES (?,1) ON CONFLICT(page_key) DO UPDATE SET views=views+1 RETURNING views").bind("job:"+Number(jobId)).first();
      return json({count:row?.views||0});
    }
    await env.DB.prepare("UPDATE site_stats SET value=value+1 WHERE key='page_views'").run();
    const row=await env.DB.prepare("SELECT value FROM site_stats WHERE key='page_views'").first();
    return json({count:row?.value||0});
  } catch(e) { return json({error:"Counter vorübergehend nicht verfügbar."},503); }
}