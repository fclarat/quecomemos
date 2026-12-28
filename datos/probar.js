// Uso: node datos/probar.js [super]  (sin super prueba todos)
const fs=require('fs'),vm=require('vm'),path=require('path'),A=path.join(__dirname,'../app/');
for(const f of['precios.js','recetas.js','motor.js'])vm.runInThisContext(fs.readFileSync(A+f,'utf8'));
let mal=0;const ok=(c,m)=>{if(!c){mal++;if(mal<15)console.log('FALLA',m)}};
const S=process.argv[2]?[process.argv[2]]:Object.keys(PRECIOS.super);
for(const r of RECETAS)for(const k in r.ing)ok(ING[k],r.nombre+' '+k);
for(const L of Object.values(CONTIENE))for(const k of L)ok(ING[k],'contiene '+k);
const base={clima:'templado',super:S[0],presupuesto:90000,adultos:2,chicos:2,noches:6,vianda:false,horno:true,minutos:75,gustos:[],restr:[],noGusta:[],tengo:['aceite']};
// compra contra fuerza bruta (hasta 10% de diferencia por combinar solo dos tamaños)
for(const s of S)for(const k in PRECIOS.super[s])for(const n of[.4,1.7,3.2]){
  const L=PRECIOS.super[s][k],need=L[0][0]*n,b=Motor.comprar(s,k,need);
  const q=b.items.reduce((a,[p,c])=>a+p[0]*c,0),t=b.items.reduce((a,[p,c])=>a+p[1]*c,0);
  ok(q>=need*.95-1e-6,'cubre '+s+k);ok(t===b.total,'suma '+s+k);
  let best=1e12;const go=(i,q,c)=>{if(c>=best)return;if(q>=need*.95-1e-9){best=c;return}if(i>=L.length)return;for(let m=0;m<=Math.ceil(need/L[i][0]);m++)go(i+1,q+m*L[i][0],c+m*L[i][1])};go(0,0,0);
  ok(b.total<=best*1.1,'optimo '+s+' '+k+' '+b.total+' vs '+best)}
// link de carrito: lleva todo lo de la lista, con cantidades enteras
for(const s of S){const c={...base,super:s},L=Motor.lista(Motor.planear(c,5),c),r=Motor.carrito(L,'x',[]),sal=Motor.carrito(L,'x',[L.items[0].k]);
  ok(r.n>=L.items.length*.8,'carrito incompleto '+s+' '+r.sin);
  ok(/^https:\/\/x\/checkout\/cart\/add\?(sku=\d+&qty=0*[1-9]\d*&seller=1&)+sc=1$/.test(r.url),'link '+r.url);ok(sal.n<=r.n,'tachado');
  // aunque la tienda ordene los valores por separado, cada código conserva su cantidad
  const v=k=>[...r.url.matchAll(RegExp(k+'=(\\d+)','g'))].map(m=>m[1]);ok(v('sku').slice().sort()+''===v('sku')+''&&v('qty').slice().sort()+''===v('qty')+'','orden '+s)}
let n=0,tmax=0;const T=Object.keys(CONTIENE);
for(const k in ING)ok(KCAL[k]>0,'kcal '+k);for(const r of RECETAS){const q=Motor.kcal(r.id);ok(q>=250&&q<=1250,'kcal rara '+r.nombre+' '+q)}
for(const s of S)for(const d of['pescetariano','vegetariano','vegano'])console.log(s,d,Motor.posibles({...base,super:s,dieta:d}).length,'sin gluten',Motor.posibles({...base,super:s,dieta:d,alergia:['gluten']}).length);
for(const s of S)for(const rs of[[],...T.map(x=>[x]),['gluten','lacteos'],['vegetariano','huevo'],['gluten','lacteos','huevo','soja']])for(const horno of[true,false]){
  const c={...base,super:s,restr:rs,horno},t0=Date.now(),p=Motor.planear(c,7);tmax=Math.max(tmax,Date.now()-t0);n++;
  if(!p){console.log('sin plan',s,rs,horno);continue}
  const L=Motor.lista(p,c),u=Motor.planear.ultimo;ok(Math.abs(L.total-u.total)<1,'total incremental '+L.total+' vs '+u.total);
  ok(L.faltan.length===0,'faltan '+L.faltan);const cs=Motor.costos(p,c,L).reduce((a,b)=>a+b,0);ok(Math.abs(cs-L.total)<1,'costos por cena');
  // optimo local: ningun cambio de una sola receta baja de lo que no entra en el presupuesto
  if(L.total>c.presupuesto)p.forEach((_,i)=>Motor.opciones(p,i,c).forEach(o=>ok(o.dif>=-1,'habia algo mas barato')));
  const f=[p[0],p[2]].filter(x=>x!=null),pf=Motor.planear(c,99,f);ok(f.every(x=>pf.includes(x)),'fijas');
  const nu=Motor.planear({...c,nunca:[p[0]]},7);ok(!nu||!nu.includes(p[0]),'nunca');
  ok(new Set(p).size===p.length,'repite');if(p.length<6)console.log('solo',p.length,'noches:',s,rs+'','horno',horno);
  for(const id of p){const r=RECETAS[id];for(const x of rs)for(const k in r.ing)ok(!CONTIENE[x].includes(k),x+' '+r.nombre);for(const x of rs)for(const k of r.aparte)ok(!(APARTE_CONTIENE[x]||[]).includes(k),x+' aparte '+r.nombre);ok(!r.fuera&&(r.fuente||r.respaldo||r.id===153),'sin fuente '+r.nombre);ok(horno||r.eq!=='horno','horno')}}
// con calor: nada de guisos ni polenta mientras haya con qué reemplazarlos
for(const s of S)for(const rs of[[],...T.map(x=>[x]),['vegetariano','gluten'],['vegano','gluten']]){const c={...base,super:s,restr:rs,clima:'calor',gustos:['clasico'],presupuesto:150000},p=Motor.planear(c,3)||[],h=Motor.posibles(c).filter(r=>!Motor.pesada(r.id,c)).length,f=p.filter(i=>Motor.pesada(i,c)).length;
  ok(f<=Math.max(0,6-h),'pesada con calor '+s+' '+rs);if(h<6)console.log('pocas para el calor',s,rs+'',h)}
ok(Motor.planear({...base,clima:'calor',gustos:['olla'],presupuesto:200000},3).some(i=>RECETAS[i].tags.includes('olla')),'olla pedida con calor');
// prioridades y montos sugeridos
for(const k in ING)ok(PROT[k]>=0,'proteina '+k);
for(const s of S){const c={...base,super:s,clima:'calor',gustos:['clasico'],presupuesto:90000},P=Motor.planear(c,3),pr=(p,m)=>p.reduce((a,i)=>a+Motor.nutri(i)[m],0)/p.length;const o=[s];
  for(const m of['prote','verdura']){const q=Motor.planear({...c,meta:m},3);ok(pr(q,m)>pr(P,m),'prioridad '+m+' '+s);o.push(m,Math.round(pr(P,m))+'>'+Math.round(pr(q,m)))}
  {const q=Motor.planear({...c,meta:'nutri'},3).filter(i=>RECETAS[i].nutri).length;ok(q>=Math.min(2,Motor.posibles(c).filter(r=>r.nutri&&!Motor.pesada(r.id,c)).length),'nutricionistas '+s+' '+q);o.push('nutri',q)}
  // favoritos: uno solo no ocupa toda la semana; varios aparecen todos
  for(const M of[['parrilla'],['finde'],['pastas'],['bodegon'],['parrilla','pastas'],['finde','bodegon','pastas'],['parrilla','finde','pastas','bodegon','nutri']]){const d={...c,presupuesto:130000,meta:M},Q=Motor.cuota(d),q=Motor.planear(d,3);
    const H=M.map(m=>[m,q.filter(i=>Motor.favorito(i,d)===m).length,Motor.posibles(d).filter(r=>Motor.favorito(r.id,d)===m&&!Motor.pesada(r.id,d)).length]);
    for(const[m,h,hay]of H)ok(h>=Math.min(1,hay)&&h<=Q+1&&(M.length>1||h>=Math.min(Q,hay)),'favoritos '+s+' '+M+' '+m+' '+h);o.push(H.map(x=>x[0]+x[1]).join('+'))}
  const b=Motor.lista(Motor.planear({...c,meta:'plata'},3),c).total,a=Motor.lista(P,c).total;ok(b<a,'rinda '+s);o.push('plata',a+'>'+b);
  for(const[ad,ch,no]of[[1,0,5],[2,2,6],[10,8,7]]){const d={...c,adultos:ad,chicos:ch,noches:no},v=Motor.niveles(d);ok(v[0]<=v[1]&&v[1]<=v[2],'niveles');for(const m of v)ok(Motor.lista(Motor.planear({...d,presupuesto:m},4),d).total<=m,'nivel no alcanza '+s+m);o.push(v.join('/'))}
  console.log(...o)}
console.log('planes',n,'max ms',tmax);
for(const s of S){const f=m=>{const c={...base,super:s,presupuesto:m};return Motor.lista(Motor.planear(c,3),c).total};
  const a=f(1000),b=f(90000);ok(b<=90000||a>90000,'se pasa del presupuesto '+s);
  console.log(s,'recetas',Motor.posibles({...base,super:s}).length,'minimo',a,'con 90k',b,'con 150k',f(150000))}
if(S.length>1||process.argv[3]){const p=Motor.planear(base,3);console.log(p.map(i=>RECETAS[i].nombre));
  console.log(Motor.lista(p,base).items.map(x=>x.k+' '+Math.round(x.need)+' -> '+x.items.map(([a,n])=>n+'x'+a[0])+' $'+x.total).join('\n'));
  console.log(Motor.comparar(p,base).map(x=>x.s+' '+x.total+' '+x.faltan).join(' | '))}
console.log(mal?mal+' FALLAS':'TODO OK');process.exit(mal?1:0);
