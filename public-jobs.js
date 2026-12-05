async function loadPublicJobs(){
 const root=document.getElementById('job-listings'); if(!root)return;
 try{
  const response=await fetch('/api/listings'); if(!response.ok)throw new Error('load');
  const jobs=await response.json(); root.replaceChildren();
  if(!jobs.length){const p=document.createElement('p');p.className='note';p.textContent='Aktuell sind keine Stellenangebote veröffentlicht.';root.append(p);return;}
  for(const job of jobs){
   const a=document.createElement('a');a.className='job';a.href='/stellenangebot?id='+encodeURIComponent(job.id);
   const eyebrow=document.createElement('div');eyebrow.className='eyebrow';eyebrow.textContent='Aktuelle Ausschreibung';
   const h=document.createElement('h2');h.textContent=job.title;
   const p=document.createElement('p');p.textContent=(job.description||'').slice(0,220)+((job.description||'').length>220?'…':'');
   const tags=document.createElement('div');tags.className='tags';
   for(const value of [job.location,job.employment_type,job.salary])if(value){const s=document.createElement('span');s.className='tag';s.textContent=value;tags.append(s);}
   const link=document.createElement('span');link.className='link';link.textContent='Stellenangebot ansehen →';
   a.append(eyebrow,h,p,tags,link);root.append(a);
  }
 }catch(e){/* Der statische Fallback bleibt sichtbar. */}
}
(async()=>{loadPublicJobs();try{const r=await fetch('/api/stats',{method:'POST'});const d=await r.json();const n=document.getElementById('visitor-total');if(n)n.textContent=Number(d.total||0).toLocaleString('de-DE')}catch{}})();