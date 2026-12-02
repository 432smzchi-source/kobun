/* 再読文字トレーニング：一度ネットで開いたあとは、電波がなくても開けるようにする */
const P='saidoku-',V=P+'v2',FONTS=P+'fonts-v1';
const SCOPE=new URL('./',self.location).href;
const HOME=SCOPE,FILES=['apple-touch-icon.png','icon-192.png','favicon-32.png'].map(f=>new URL(f,SCOPE).href);
/* この仕組みが受け持つのは、このフォルダの直下のファイルだけ（もう一方のアプリには触らない） */
function mine(u){return u.origin===self.location.origin&&u.pathname.startsWith(new URL(SCOPE).pathname)&&!u.pathname.slice(new URL(SCOPE).pathname.length).includes('/')}
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll([HOME,...FILES])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(P)&&k!==V&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(mine(u)){
    const p=u.origin+u.pathname;
    if(p===HOME||p===HOME+'index.html')return e.respondWith(page(r));
    return e.respondWith(file(r));
  }
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com')return e.respondWith(font(r));
});
/* ページ本体：ネットを優先（更新がすぐ届く）。つながらないときは保存したものを出す */
async function page(r){
  const c=await caches.open(V);
  const net=fetch(r).then(res=>{if(res.ok)c.put(HOME,res.clone());return res});
  const saved=()=>c.match(HOME);
  try{
    return await Promise.race([net,new Promise((_,ng)=>setTimeout(()=>ng('slow'),4000))]);
  }catch(err){
    const s=await saved();if(s)return s;
    return net;
  }
}
async function file(r){
  const c=await caches.open(V);
  const hit=await c.match(r,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res});
  if(hit){net.catch(()=>{});return hit}
  return net;
}
/* 書体：保存してあればそれを使い、裏で新しくする */
async function font(r){
  const c=await caches.open(FONTS);
  const hit=await c.match(r);
  const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res});
  if(hit){net.catch(()=>{});return hit}
  return net;
}
