// Guarda la app en el teléfono: abre al instante y funciona sin señal dentro del súper.
const V='v1'; // el despliegue lo reemplaza por la huella de los archivos
const C='quecomemos-'+V; // el dominio es compartido con otras páginas: solo se tocan los cachés propios
const CF='quecomemos-fotos'; // fotos de los platos: se guardan a medida que se ven y no se borran al actualizar
const F=['./','recetas.js','motor.js','precios.js','manifest.webmanifest','icono.svg','icono-192.png','m-parrilla.jpg','m-finde.jpg','m-pastas.jpg','m-bodegon.jpg','m-prote.jpg','m-verdura.jpg','m-nutri.jpg','m-plata.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>fetch(u+'?v='+V,{cache:'reload'}).then(x=>{if(!x.ok)throw Error(u);return c.put(u,x)})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==CF&&(x.startsWith('quecomemos-')||x==='v1'||/^[0-9a-f]{10}$/.test(x))).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.endsWith('precios.js')){ // precios: primero la red, con tope de 2 s
    e.respondWith(caches.open(C).then(async c=>{
      const red=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});red.catch(()=>{});
      const lento=new Promise(f=>setTimeout(f,2000));
      const x=await Promise.race([red.catch(()=>null),lento]);
      return x&&x.ok?x:(await c.match(r))||red}));
    return}
  if(u.pathname.includes('/fotos/')){
    e.respondWith(caches.open(CF).then(async c=>{const m=await c.match(r);if(m)return m;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}));
    return}
  e.respondWith(caches.open(C).then(c=>c.match(r,{ignoreSearch:true})).then(x=>x||fetch(r)))});
