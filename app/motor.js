// Motor del menú: sin servidor ni IA, corre en el teléfono de cada persona.
var Motor=(function(){
var memo=new Map();
// Compra más barata para cubrir "need" con los envases disponibles (combina hasta dos tamaños).
function comprar(s,k,need){
  var c=Math.ceil(need*100-1e-6),key=s+k,m=memo.get(key);if(!m)memo.set(key,m=new Map());
  var r=m.get(c);if(r!==undefined)return r;
  r=calcular(PRECIOS.super[s][k],c/100);m.set(c,r);return r}
function calcular(L,need){
  if(!L)return null;var best=null;
  need*=.95; // 5% de tolerancia: no comprar otro paquete por 20 g
  function ver(total,items){if(!best||total<best.total)best={total:total,items:items}}
  L.forEach(function(a,i){
    var na=Math.max(1,Math.ceil(need/a[0]-1e-9));ver(na*a[1],[[a,na]]);
    if(a[3])return;
    L.forEach(function(b,j){if(j===i)return;for(var n=1;n<na;n++){var m=Math.ceil((need-n*a[0])/b[0]-1e-9);if(m>0)ver(n*a[1]+m*b[1],[[a,n],[b,m]])}})});
  return best}
function porciones(c){return(c.adultos+c.chicos*.6)*(c.vianda?2:1)}
function vetados(c){var v={};c.restr.concat(c.alergia||[],c.dieta||[]).forEach(function(r){CONTIENE[r].concat(APARTE_CONTIENE[r]||[]).forEach(function(i){v[i]=1})});c.noGusta.forEach(function(i){v[i]=1});return v}
function posibles(c){var v=vetados(c),P=PRECIOS.super[c.super];
  var L=RECETAS.filter(function(r){return!r.fuera&&(c.horno||r.eq!=='horno')&&(c.minutos>=75||r.min<=c.minutos)&&r.aparte.every(function(x){return!v[x]})&&(c.nunca||[]).indexOf(r.id)<0&&Object.keys(r.ing).every(function(i){return!v[i]&&(P[i]||c.tengo.indexOf(i)>=0)})});
  // las de respaldo entran solo si no alcanzan las cenas de verdad
  return L.filter(function(r){return!r.respaldo&&!pesada(r.id,c)}).length>=10?L.filter(function(r){return!r.respaldo}):L}
function lista(ids,c,s){
  s=s||c.super;var n={},p=porciones(c),out=[],total=0,faltan=[];
  ids.forEach(function(id){var g=RECETAS[id].ing;for(var k in g)n[k]=(n[k]||0)+g[k]*p});
  for(var k in n){if(c.tengo.indexOf(k)>=0)continue;var b=comprar(s,k,n[k]);if(!b)faltan.push(k);else{total+=b.total;out.push({k:k,need:n[k],total:b.total,items:b.items})}}
  return{total:total,items:out,faltan:faltan}}
// Cuánto pesa cada cena en el total: cada compra se reparte según lo que usa cada receta.
function costos(ids,c,L){var p=porciones(c);L=L||lista(ids,c);
  return ids.map(function(id){var g=RECETAS[id].ing,t=0;L.items.forEach(function(x){if(g[x.k])t+=x.total*g[x.k]*p/x.need});return t})}
// Calorías aproximadas de una porción de adulto.
function kcal(id){var g=RECETAS[id].ing,t=0;for(var k in g)t+=g[k]*KCAL[k]/(ING[k][1]==='un'?1:100);return Math.round(t/10)*10}
// Gramos de proteína, fibra y verdura de una porción de adulto (aproximados).
function nutri(id){var g=RECETAS[id].ing,o={prote:0,fibra:0,verdura:0};for(var k in g){var u=ING[k][1]==='un'?1:.01;o.prote+=g[k]*(PROT[k]||0)*u;o.fibra+=g[k]*(FIBRA[k]||0)*u;o.verdura+=g[k]*(VERDURA[k]||0)}
  for(k in o)o[k]=Math.round(o[k]);return o}
// Lo que se prioriza: suma o resta según cuánto tiene la receta.
// Un tercio de lo que sugieren por día las Guías Alimentarias argentinas en proteína (75 g), y la mitad en verdura (400 g).
var META={prote:[25,5],verdura:[200,50]};
// Favoritos: se pueden marcar varios y se mezclan. Van de menos a más recetas: si una entra en dos, cuenta para el primero.
var TEMAS=['nutri','parrilla','finde','pastas','bodegon'];
function metas(c){return[].concat(c.meta||[])}
function tema(id,m){return m==='nutri'?!!RECETAS[id].nutri:TEMAS.indexOf(m)>=0&&RECETAS[id].tags.indexOf(m)>=0}
function favorito(id,c){var M=metas(c);return TEMAS.filter(function(m){return M.indexOf(m)>=0&&tema(id,m)})[0]||''}
// Cuántas noches por favorito: uno solo, la mitad; con varios se reparten y queda lugar para variar.
function cuota(c){return Math.max(1,Math.round(c.noches/(metas(c).filter(function(m){return TEMAS.indexOf(m)>=0}).length+1)))}
function suma(n,q){return n<q?9:-4} // puntos por sumar una noche más de un favorito que ya tiene n
function prioridad(id,c){var s=0;metas(c).forEach(function(k){var m=META[k];if(m)s+=Math.max(-3,Math.min(5,(nutri(id)[k]-m[0])/m[1]))});return s}
// Tres montos según los precios de hoy: lo justo, normal y con más carne.
var mn=new Map();
function niveles(c){var k=JSON.stringify([c.super,c.adultos,c.chicos,c.noches,c.vianda,c.horno,c.minutos,c.gustos,c.restr,c.alergia,c.dieta,c.noGusta,c.tengo,c.nunca,clima(c)]),r=mn.get(k);if(r)return r;
  function f(m,s){var d={};for(var x in c)d[x]=c[x];d.presupuesto=m;d.meta=[];var p=planear(d,s||3);return p?lista(p,d).total:0}
  var a=Math.max(f(1000),f(1000,4),f(1000,5),f(1000,6))*1.4,z=Math.max(a,f(9e6)*1.1),mil=function(x){return Math.max(1000,Math.ceil(x/1000)*1000)};
  r=[mil(a),mil(a+(z-a)*.55),mil(z)];mn.set(k,r);return r}
function rng(a){return function(){a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Clima: el que eligió la persona o, si no eligió, el del mes en Argentina.
function clima(c){if(c.clima)return c.clima;var m=new Date().getMonth()+1;return m>=11||m<=3?'calor':m>=5&&m<=9?'frio':'templado'}
// Guiso, polenta o sopa con calor: solo si pidieron olla.
function pesada(id,c){var T=RECETAS[id].tags;return clima(c)==='calor'&&T.indexOf('frio')>=0&&!(T.indexOf('olla')>=0&&c.gustos.indexOf('olla')>=0)}
function gusto(id,c){var r=RECETAS[id],T=r.tags,k=clima(c),s=(c.fav||[]).indexOf(id)>=0?4:0;T.forEach(function(t){if(c.gustos.indexOf(t)>=0)s+=3});
  if(k==='calor')s+=pesada(id,c)?-15:T.indexOf('calor')>=0?1.5:r.eq==='horno'?-1.5:0; // con calor, menos horno
  if(k==='frio')s+=T.indexOf('frio')>=0?1.5:T.indexOf('calor')>=0?-4:0;
  return s+prioridad(id,c)}
function plata(costo,c){return-(metas(c).indexOf('plata')>=0?25:2)*costo/c.presupuesto-(costo>c.presupuesto?100+400*(costo/c.presupuesto-1):0)}
function puntaje(ids,c,costo){
  var s=plata(costo,c),pr={},ba={},te={},Q=cuota(c);
  ids.forEach(function(id){var r=RECETAS[id];s+=gusto(id,c);pr[r.prot]=(pr[r.prot]||0)+1;ba[r.base]=(ba[r.base]||0)+1;var f=favorito(id,c);if(f){s+=suma(te[f]||0,Q);te[f]=(te[f]||0)+1}});
  for(var a in pr)s-=2*Math.pow(pr[a]-1,2);
  for(var b in ba)s-=1.5*Math.pow(ba[b]-1,2);
  return s}
function indice(lista){var m={};return lista.map(function(x){return x in m?m[x]:m[x]=Object.keys(m).length})}
// Búsqueda local con varios arranques. Cada prueba recalcula solo los ingredientes que cambian.
function planear(c,semilla,fijos){
  var P=posibles(c),R=rng(semilla||1),best=null,p=porciones(c);
  var pos={};P.forEach(function(r,i){pos[r.id]=i});
  fijos=(fijos||[]).filter(function(f){return f in pos});
  var N=Math.min(c.noches,P.length);if(!N)return null;fijos=fijos.slice(0,N).map(function(f){return pos[f]});
  var ks=[],ki={};
  var G=P.map(function(r){var o=[];for(var k in r.ing){if(c.tengo.indexOf(k)>=0)continue;if(!(k in ki)){ki[k]=ks.length;ks.push(k)}o.push(ki[k],r.ing[k]*p)}return o});
  var pun=P.map(function(r){return gusto(r.id,c)+R()*2.5}),pr=indice(P.map(function(r){return r.prot})),ba=indice(P.map(function(r){return r.base}));
  var Q=cuota(c),te=P.map(function(r){return TEMAS.indexOf(favorito(r.id,c))+1}),ct=new Int16Array(TEMAS.length+1); // te 0: ningún favorito
  var K=ks.length,need=new Float64Array(K),cos=new Float64Array(K),d=new Float64Array(K),cp=new Int16Array(P.length+1),cb=new Int16Array(P.length+1);
  function precio(k,n){return n<1e-6?0:comprar(c.super,ks[k],n).total}
  for(var v=0;v<4||v<20&&best.total>c.presupuesto;v++){ // si no entra en la plata, sigue probando
    var pool=P.map(function(_,i){return i}).filter(function(i){return fijos.indexOf(i)<0});
    for(var i=pool.length-1;i>0;i--){var j=Math.floor(R()*(i+1)),x=pool[i];pool[i]=pool[j];pool[j]=x}
    var cur=fijos.concat(pool.slice(0,N-fijos.length)),en=new Uint8Array(P.length),total=0,ps=0;
    need.fill(0);cp.fill(0);cb.fill(0);ct.fill(0);
    cur.forEach(function(r){en[r]=1;ps+=pun[r];ps-=2*(2*cp[pr[r]]-1)*(cp[pr[r]]>0);ps-=1.5*(2*cb[ba[r]]-1)*(cb[ba[r]]>0);cp[pr[r]]++;cb[ba[r]]++;if(te[r])ps+=suma(ct[te[r]]++,Q);for(var g=G[r],u=0;u<g.length;u+=2)need[g[u]]+=g[u+1]});
    for(var k=0;k<K;k++)total+=cos[k]=precio(k,need[k]);
    var sc=ps+plata(total,c),mejora=true;
    while(mejora){mejora=false;
      for(var q=fijos.length;q<N;q++){
        var bz=-1,bs=sc+1e-9,bt=0,bp=0,o=cur[q],go=G[o];
        // puntos sin la receta que sale
        var a=pr[o],b=ba[o],n1=cp[a]-1,n2=cb[b]-1,p0=ps-pun[o]+(n1>0?2*(2*n1-1):0)+(n2>0?1.5*(2*n2-1):0);cp[a]--;cb[b]--;if(te[o])p0-=suma(--ct[te[o]],Q);
        for(var z=0;z<P.length;z++){if(en[z])continue;
          var m1=cp[pr[z]],m2=cb[ba[z]],pn=p0+pun[z]-(m1>0?2*(2*m1-1):0)-(m2>0?1.5*(2*m2-1):0)+(te[z]?suma(ct[te[z]],Q):0);
          if(pn<=bs-1e-9&&total<=c.presupuesto&&pn<=bs)continue; // ni gratis mejora
          var gz=G[z],t=total,w;
          for(w=0;w<go.length;w+=2)d[go[w]]-=go[w+1];for(w=0;w<gz.length;w+=2)d[gz[w]]+=gz[w+1];
          for(w=0;w<go.length;w+=2){var e=go[w];if(d[e]!==0){t+=precio(e,need[e]+d[e])-cos[e];d[e]=0}}
          for(w=0;w<gz.length;w+=2){e=gz[w];if(d[e]!==0){t+=precio(e,need[e]+d[e])-cos[e];d[e]=0}}
          var s=pn+plata(t,c);if(s>bs){bs=s;bz=z;bt=t;bp=pn}}
        if(bz<0){cp[a]++;cb[b]++;ct[te[o]]++;continue}
        cur[q]=bz;en[o]=0;en[bz]=1;cp[pr[bz]]++;cb[ba[bz]]++;ct[te[bz]]++;total=bt;ps=bp;sc=bs;mejora=true;
        for(w=0;w<go.length;w+=2)need[go[w]]-=go[w+1];for(w=0;w<G[bz].length;w+=2)need[G[bz][w]]+=G[bz][w+1];
        [go,G[bz]].forEach(function(g){for(var u=0;u<g.length;u+=2)cos[g[u]]=precio(g[u],need[g[u]])})}}
    if(!best||sc>best.sc)best={ids:cur.map(function(i){return P[i].id}),sc:sc,total:total}}
  planear.ultimo=best;return ordenar(best.ids)}
// No repetir proteína ni base dos noches seguidas, si se puede.
function ordenar(ids){
  var rest=ids.slice(),o=[rest.shift()];
  while(rest.length){var u=RECETAS[o[o.length-1]],bi=0,bv=99;
    rest.forEach(function(id,i){var r=RECETAS[id],v=(r.prot===u.prot?2:0)+(r.base===u.base?1:0);if(v<bv){bv=v;bi=i}});
    o.push(rest.splice(bi,1)[0])}
  return o}
// Reemplazos posibles para una noche, de mejor a peor, con cuánto cambia el total.
function opciones(ids,pos,c){
  var hoy=lista(ids,c).total;
  return posibles(c).filter(function(r){return ids.indexOf(r.id)<0}).map(function(r){var t=ids.slice();t[pos]=r.id;var x=lista(t,c).total;return{id:r.id,dif:x-hoy,p:puntaje(t,c,x)}}).sort(function(a,b){return b.p-a.p})}
// Link que abre la tienda del súper con todo en el carrito. "salvo": lo que ya está tachado.
// Carrefour ordena los valores del link y mezclaría las cantidades: van ordenados por código y con
// ceros adelante (de más a menos) para que ese orden no los cambie.
function carrito(L,dominio,salvo){
  var q=[],sin=[];
  L.items.forEach(function(x){if(salvo.indexOf(x.k)>=0)return;
    if(!x.items.every(function(a){return a[0][5]})){sin.push(x.k);return}
    x.items.forEach(function(a){q.push([a[0][5],a[1]*(a[0][6]||1)])})});
  q.sort(function(a,b){return a[0]<b[0]?-1:1});
  return{url:q.length?'https://'+dominio+'/checkout/cart/add?'+q.map(function(a,i){return'sku='+a[0]+'&qty='+'0'.repeat(q.length-1-i)+a[1]+'&seller=1'}).join('&')+'&sc=1':'',n:q.length,sin:sin}}
function comparar(ids,c){return Object.keys(PRECIOS.super).map(function(s){var l=lista(ids,c,s);return{s:s,total:l.total,faltan:l.faltan}})}
return{tema:tema,favorito:favorito,cuota:cuota,nutri:nutri,niveles:niveles,clima:clima,pesada:pesada,kcal:kcal,comprar:comprar,carrito:carrito,porciones:porciones,posibles:posibles,lista:lista,costos:costos,planear:planear,opciones:opciones,comparar:comparar,puntaje:puntaje}})();
