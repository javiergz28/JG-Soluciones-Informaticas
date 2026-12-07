// Read only the existing public editorial data. No cross-repo write or extra cron.
export const LIVE='https://javiergz28.github.io/JG-NextGen-Radar/data/radar.json';
const validDate=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
const str=s=>typeof s==='string'&&s.trim().length>0;
const https=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
export function validEdition(d){
 if(!d||d.schemaVersion!==1||!validDate(d.updatedAt))return false;
 const ids=new Set(),urls=new Set();
 for(const k of ['news','repositories','videos']){
  if(!Array.isArray(d[k]))return false;
  for(const i of d[k]){
   if(!i||!str(i.id)||ids.has(i.id)||!str(i.title)||!https(i.url)||urls.has(i.url)||!validDate(i.publishedAt))return false;
   ids.add(i.id);urls.add(i.url);
   if(k==='news'&&!(i.editorialStatus==='verified'&&str(i.summary)&&str(i.category)&&str(i.impact)&&validDate(i.sourcePublishedAt)&&(!i.eventDate||(/^\d{4}-\d{2}-\d{2}$/.test(i.eventDate)&&validDate(i.eventDate)))&&Array.isArray(i.sources)&&i.sources.length&&i.sources.every(x=>x&&https(x.url)&&str(x.name||x.id))&&(!i.sections||(Array.isArray(i.sections)&&i.sections.every(x=>x&&str(x.heading)&&str(x.text))))))return false;
   if(k==='repositories'&&!(i.editorialStatus==='verified'&&str(i.summary)&&str(i.useCase)&&str(i.requirements)&&str(i.caution)&&str(i.license)&&https(i.readmeUrl)&&Array.isArray(i.steps)&&i.steps.every(str)))return false;
   if(k==='videos'&&!(str(i.videoId)&&https(i.thumbnail)))return false;
  }
 }
 return true;
}
async function read(fetcher,url){
 const r=await fetcher(url,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(4500)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const d=await r.json();if(!validEdition(d))throw Error('Invalid Radar edition');return d;
}
export async function loadRadarData(fetcher=fetch){
 const [local,live]=await Promise.allSettled([read(fetcher,'./data/radar.json'),read(fetcher,LIVE)]);
 const a=local.status==='fulfilled'?local.value:null,b=live.status==='fulfilled'?live.value:null;
 if(b&&(!a||Date.parse(b.updatedAt)>=Date.parse(a.updatedAt)))return {data:b,source:'live'};
 if(a)return {data:a,source:'snapshot'};
 throw Error('No valid Radar edition');
}
