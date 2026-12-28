"""De los candidatos crudos a precios.json: por super e ingrediente, hasta 4 envases [cantidad, precio, nombre]."""
import json,re,statistics,datetime,unicodedata,os,sys
D=os.path.dirname(os.path.abspath(__file__))
n=lambda s:unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()
# id: (unidad, incluye, excluye)
R={
'arroz':('g',r'^arroz.*(largo fino|00000)',r'integral|parbo|saboriz|listo|yamani|doble|bio|organ'),
'fideos':('g',r'^fideos?.*(tirabuz|mostachol|codit|rigat|penne|fusill)',r'integral|sin tacc|gluten|sin gluten|arroz|legum|lentej|vegeta|queso|salsa|instant|proteic|keto'),
'spaghetti':('g',r'^fideos?.*(spag|espag|tallar)',r'integral|tacc|gluten|arroz|legum|instant|proteic|keto|konjac|vegeta|huevo'),
'polenta':('g',r'polenta',r'saboriz|queso|lista|box|caprese|galle|snack|horno|vegeta|integral|funghi|plato'),
'lentejas':('g',r'^lentejas?\b',r'turca|roja|coral|snack|hamburg|guis|organ'),
'garbanzos':('g',r'^garbanzos?\b',r'snack|harina|humm|tostad'),
'porotos':('g',r'^porotos?\b',r'soja|mung|aduki|snack'),
'harina':('g',r'^harina.*(000|trigo)',r'integral|leud|tacc|centeno|organ|pizza|avena'),
'pan_rallado':('g',r'^(pan rallado|rebozador)',r'tacc|gluten|saboriz|integral|provenz|ajo|salvado|avena|arroz|maiz'),
'pure_tomate':('g',r'^pure de tomate',r'organ'),
'aceite':('ml',r'^aceite.*girasol',r'soja|mezcla|oliva|aerosol|spray|alto ole|organ|rocio|saboriz'),
'huevos':('un',r'^huevos?\b',r'pascua|jueg|sarten|didac|codorn|choco|kinder|sorpresa|timer|mayon|arcoiris|polvo|liquid|decor|pint|rellen'),
'leche':('ml',r'^leche.*enter',r'polvo|desl|almen|choco|condens|cacao|capil|corporal|sin lactosa|0%|cabra|infant|bebe|cultiv'),
'queso_cremoso':('g',r'^queso.*(cremoso|cuartirolo|port salut)',r'unta|light|descrem|rallad|sin lactosa|vegan|tacc.*unt|crema|dulce'),
'queso_rallado':('g',r'^queso.*rallad',r'vegan|mozza|muzza|hebra|cheddar|light'),
'manteca':('g',r'^manteca\b',r'cacao|mani|corporal|vegan|karite|light|cacahu'),
'crema':('ml',r'^crema de leche|^crema.*(coccion|culinaria)',r'vegan|sin lactosa|aerosol|chanti|polvo'),
'tapas_tarta':('un',r'^tapas? (de|para|p/).*(tarta|pascualina)',r'empanad|integral|light|balance|tacc|copet'),
'tapas_empanada':('un',r'^tapas?.*empanad',r'copet|integral|tacc|light|balance|mini|pascualin'),
'prepizza':('un',r'^(pre ?-?pizza)',r'tacc|integral|mini|pizzeta|queso|muzz|salvado'),
'pan_lactal':('g',r'^pan .*(lactal|blanco|molde|mesa)',r'integral|salvado|tacc|gluten|rallad|hambur|pancho|arabe|semill|multic|light|vienn|negro'),
'atun':('g',r'^atun',r'gato|perro|sin gluten.*ensalada|ensalada|pate|lomit.*oliva|fresco|congel'),
'arvejas':('g',r'^arvejas?',r'partid|snack|jardinera|zanahoria|choclo'),
'choclo':('g',r'^choclo.*(gran|lata|amarill|entero|crem)|^granos? de choclo',r'pop|snack|bebe|baby|espiga'),
'jamon':('g',r'^jamon cocido',r'pizza|crudo|sandw|queso|tarta|empan'),
'salchichas':('un',r'^salchichas?',r'perro|gato|vegan|parrill|aleman|snack|soja|queso|copet|pollo'),
'picada':('g',r'^(carne )?picada|^carne picada',r'cerdo|pollo|pavo|vegan|tabla|premium|tartare|soja|not'),
'pollo':('g',r'^pollo (entero|fresco|congelado|parrillero|con menud)',r'arroll|rebo|medall|gato|perro|orgán|deshues|suprem|trozad|relle'),
'suprema':('g',r'^(supremas?|pechuga)',r'rebo|gato|perro|pavo|vegan|sodio|soja|empan|jam|relle|fetead|cocid|ahum|marin|finas'),
'bife':('g',r'(nalga|cuadrada|bola de lomo|cuadril|peceto|milanesas? de novi|milanesas? de ternera)',r'cerdo|pollo|rebo|soja|colita|vegan|empan|perro|gato|prepar'),
'guiso':('g',r'(roast ?beef|paleta|falda|osobuco|aguja|carnaza|tortuguita|azotillo)',r'cerdo|padel|playa|jamon|cocid|fiambre|pintu|sombr|ping|maquil|jug|cordero|sandw|sandia|mesa|tenis|tennis|bagliet|pollo|perro'),
'cerdo':('g',r'(bondiola|carre|pechito|costilla|paleta|pulpa|churrasco|milanesa).*cerdo|cerdo.*(bondiola|carre|pechito|paleta|costilla)',r'feta|ahumad|curad|perro|gato|cocid|rebo|fiambre|salsa|pate|grasa|marin|sandw|lista'),
'merluza':('g',r'(filet|merluza).*(merluza|filet)|^filet',r'rebo|empan|gato|perro|medall|romana|bast|milan|negra|salm|abadej|formit|croc|apanad|hierba'),
'noquis':('g',r'^noquis',r'relle|tacc|gluten|espin|remol|calab|salsa|premezc|polvo|deshidr'),
'caldo':('un',r'^caldo.*(verdura|gallina|carne)',r'polvo|sachet|liquido|saboriz|tacc.*polvo'),
'papa':('g',r'^papas?\b',r'frit|lays|libro|noise|pure|bast|congel|mini|noquis|pan |snack|pay|cong|noisette|corte|cubo|cuña|rustic|bebe|andina|prefri|pringles|krachit|pehu|tub|acanal|ondul|light|clasic|crema|queso|jamon|sabor|sal\b'),
'batata':('g',r'^batatas?\b',r'dulce|frit|snack|congel|chips|lata|almib|bast|cubo|morada'),
'cebolla':('g',r'^cebolla\b',r'verdeo|deshid|morad|crisp|frit|congel|polvo|picad|escab|aro|vinag|crocan|caramel|blanca'),
'zanahoria':('g',r'^zanahorias?\b',r'rallad|bab|congel|cubo|snack|bolsa ens|jugo|peluche|juliana'),
'tomate':('g',r'^tomates?\b',r'cherr|lata|triturad|pelad|pure|seco|cubet|salsa|extract|perita en|peritas? en|conser|kumat|deshid|entero|polvo|ketch|jugo|pulp|pack|botella|semill'),
'zapallo':('g',r'^zapallos?.*(anc|coreano|butter|cabut|ingles)|^(anco|calabaza|cabutia)',r'congel|cubo|pure|hallow|dulce|semil|sopa|pelad|bandeja|trozad'),
'zapallito':('g',r'^zapall?itos?.*|^zucch?ini',r'congel|relle|cubo|tarta|semil|spiral|fideos'),
'morron':('g',r'^(morron|aji morron|pimiento)',r'lata|vinag|congel|asad|polvo|aceit|conser|frasco|deshid|tricol|natur|enteros'),
'berenjena':('g',r'^berenjenas?\b',r'escab|aceit|vinag|congel|frasco|milan|relle|semil'),
'acelga':('un',r'^acelga',r'congel|cubo|tarta|semil|lavad|granja'),
'espinaca':('g',r'^espinacas?.*',r'tarta|crema|noquis|semil|polvo|atado|planta'),
'lechuga':('g',r'^lechuga',r'semil|mix|gourmet|lavada'),
'limon':('g',r'^limon(es)?\b',r'jugo|limpia|deterg|desod|jabon|licor|aroma|cello|mini'),
'chorizo':('g',r'^chorizos?\b',r'bife|pollo|colorad|candelar|iberic|aleman|copet|light|vegan|riojan|cantimp|espan|cocid|wagyu|feta|seco|salami|picant|bombon|super'),
'asado':('g',r'^asado (de|del|carnic)',r'cerdo|cordero|premium|americano|minutero|sabor|horno|rostiz|pollo|congel|vegan'),
'vacio':('g',r'^vacio',r'cerdo|premium|wagyu|horno|cordero|congel|bolsa|especial'),
'matambre':('g',r'^matambre',r'premium|casero|pizza|ensalada|cerdo|arroll|feta|pollo|relle'),
'mayonesa':('g',r'^mayonesa',r'light|livian|pesto|ajo|ahumad|asado|sabor|vegan|oliva|picant|lima|limon|organ|veggie|huevo de|palta|cheddar|bacon'),
'pan_frances':('un',r'^(pan )?baguett?e?\b',r'hummus|cebolla|cereal|gluten|tacc|mini|semill|integral|salvado|congel|relle|queso|jamon'),
'pan_pancho':('un',r'^pan (para|de) (super ?)?panchos?',r'artesano|brio|tacc|gluten|integral|salvado'),
'remolacha':('g',r'^remolachas?\b',r'cocid|cubos|organ|congel|rallad|color|frasco'),
'ravioles':('g',r'^ravioles',r'carne|pollo|jamon|nuez|tacc|gluten|integral|cerdo|cordero|salmon|osobuco|x 1 un|deshid|seca'),
'ricota':('g',r'^ricott?a\b',r'dulce|vegan|untable|postre'),
'pan_hamburguesa':('un',r'^pan (para |de )?(papa para )?hamburguesas?',r'tacc|gluten|integral|salvado|mini|brio|artesano|queso|parmesano'),
'palta':('un',r'^palta',r'congel|vela|plato|taza|bowl|snack|servillet|organ'),
'aceitunas':('g',r'^aceitunas verdes',r'ajo|ahumad|picant|sabor|aliñ|condim|griega'),
'pepino':('g',r'^pepinos?\b',r'organ|agridul|vinag|frasco|gourmet|lata|encurt|semil'),
'brocoli':('g',r'^brocoli',r'organ|mix|tarta|medall|nugget|semil|salsa'),
'repollo':('g',r'^repollo',r'organ|semil|bruse|chucrut'),
'champinones':('g',r'^champignones',r'portobell|salsa|aceit|escab|relle'),
'cheddar':('g',r'^queso cheddar',r'vegan|salsa|unta|dip|sabor|polvo|hebra'),
'pionono':('un',r'^pionono',r'chocolate|relle|mini|tacc|dulce de'),
'rapiditas':('un',r'(rapiditas|tortillas?).*(trigo|clasic|rapidit|bimbo|taco|burrito|wrap)|^rapiditas',r'papa|integral|tacc|gluten|maiz|nacho|arroz|huevo|sarten|salvado|verdura|snack|chips|mini|espinaca|kit|jamon'),
}
POR_KG={'pepino','brocoli','repollo','cheddar','chorizo','asado','vacio','matambre','remolacha','papa','batata','cebolla','zanahoria','tomate','zapallo','zapallito','morron','berenjena','lechuga','limon','picada','pollo','pata_muslo','suprema','bife','guiso','cerdo','merluza','queso_cremoso','jamon'}
def tam(name,u):
    t=n(name).replace(',','.')
    if u=='un':
        m=re.findall(r'(?:x\s*)?(\d+)\s*(?:un\b|uni|ud|u\b|u\.|unid|cubos|maple|tapas|salch|cabeza)',t) or re.findall(r'\bx\s*(\d+)\b(?!\s*(?:grs?|g|kg|cc|ml|lts?|l)\b)',t)
        return float(m[-1]) if m else None
    m=re.findall(r'(\d+(?:\.\d+)?)\s*(kg|kilo|k\b|grs?|gramos|g\b|ml|cc|cm3|litros?|lts?|lt|l\b)',t)
    if not m:return 1000. if re.search(r'\b(kg|kilo)\b',t) else (1000. if u=='ml' and 'litro' in t else None)
    v,k=m[-1];return float(v)*(1000 if k[0] in 'kl' else 1)
SUP=['carrefour','dia','jumbo','disco','vea','mas'];out={s:{} for s in SUP}
crudo={}
for s in SUP:
    try:crudo[s]=json.load(open(f'{D}/crudo_{s}.json',encoding='utf8'))
    except OSError:crudo[s]={}
for s in SUP:
    pool={}
    for L in crudo[s].values():
        for x in L:
            if len(x)>8:pool[x[0]]=x
    for k,(u,inc,exc) in R.items():
        c=[]
        for name,p,mu,mult,cat,ean,link,sku,vend,*_ in pool.values():
            t=n(name);cod=sku if vend=='1' else ''   # codigo para armar el carrito (solo lo que vende el propio super)
            if not re.search(inc,t) or re.search(exc,t) or re.search(r'mascota|juguet|bazar|hogar|libr|perfum|limpieza|bebes|electro|textil|jardin',n(cat)):continue
            if k in POR_KG and mu=='kg':
                m=max(mult,.1)*1000
                c.append([m,p*m/1000,name,1,link,cod,max(1,round(m/1000/mult))])          # suelto: se compra por multiplos de m
            else:
                q=tam(name,u)
                if k=='tapas_tarta':q=1. if (tam(name,'g') or 0)>=380 else None   # 1 envase = 1 tarta
                if q is None and u=='un' and k in('ajo','acelga','prepizza','pan_frances','palta','pionono'):q=1.
                if q:c.append([q,p,name,0,link,cod,1])
        out[s][k]=c
fin={s:{} for s in SUP};avis=[]
for k in R:
    ref=[min(x[1]/x[0] for x in out[s][k]) for s in SUP if out[s][k]]
    if not ref:avis.append(f'{k}: NADA');continue
    med=statistics.median(ref)
    for s in SUP:
        c=[x for x in out[s][k] if med/2.5<x[1]/x[0]<med*3.5]
        b={}
        for x in sorted(c,key=lambda x:x[1]/x[0]):b.setdefault(x[0],x)
        # descartar envases dominados: mas chico pero igual o mas caro
        L=sorted(b.values());L=[x for x in L if not any(y[0]>x[0] and y[1]<=x[1] for y in L)]
        suelto=[x for x in L if x[3]]
        if suelto:L=[min(suelto,key=lambda x:x[1]/x[0])]
        L=sorted(L,key=lambda x:x[1]/x[0])[:4]
        if L:fin[s][k]=[[round(x[0]),round(x[1]),x[2].strip(),x[3],x[4],x[5]]+([x[6]] if x[6]>1 else []) for x in L]
    falta=[s for s in SUP if k not in fin[s]]
    if falta:avis.append(f'{k}: falta en {",".join(falta)}')
for d in fin.values():
    for L in d.values():
        for x in L:
            if not str(x[4]).startswith('https://'):x[4]=''
# Si un super no respondio o vino incompleto, quedan sus ultimos precios buenos con su fecha.
try:
    t=open(f'{D}/../app/precios.js',encoding='utf8').read();viejo=json.loads(t[t.index('{'):t.rindex(';')])
except (OSError,ValueError):viejo={'super':{}}
fechas={}
for s in SUP:
    if len(fin[s])>=len(R)*.8:fechas[s]=datetime.date.fromtimestamp(os.path.getmtime(f'{D}/crudo_{s}.json')).isoformat()
    elif s in viejo['super']:
        fin[s]=viejo['super'][s];fechas[s]=viejo.get('fechas',{}).get(s,viejo.get('fecha'));avis.append(f'{s}: se conservan los precios del {fechas[s]}')
    else:sys.exit(f'{s}: sin precios')
datos={'fecha':max(fechas.values()),'fechas':fechas,'super':fin}
open(f'{D}/../app/precios.js','w',encoding='utf8').write('// Generado por datos/filtrar.py: [cantidad, precio, nombre, suelto, link, codigo, unidades por codigo si no es 1]\nvar PRECIOS='+json.dumps(datos,ensure_ascii=False,separators=(',',':')).replace('},"','},\n"')+';\n')
if '-v' in sys.argv:
    for k in R:
        print('#',k)
        for s in SUP:
            print('  ',s[:5],[(x[0],x[1],x[2][:38]) for x in fin[s].get(k,[])][:2])
print('AVISOS');print('\n'.join(avis))
