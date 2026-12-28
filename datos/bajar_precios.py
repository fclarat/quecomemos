"""Baja candidatos de precio por ingrediente. Un hilo por super (pedidos en serie dentro de cada uno)."""
import json,time,urllib.request,urllib.parse,sys
from concurrent.futures import ThreadPoolExecutor
S={'carrefour':'www.carrefour.com.ar','dia':'diaonline.supermercadosdia.com.ar','jumbo':'www.jumbo.com.ar','disco':'www.disco.com.ar','vea':'www.vea.com.ar','mas':'www.masonline.com.ar'}
Q={'arroz':'arroz largo fino','fideos':'fideos tirabuzon','spaghetti':'fideos spaghetti','polenta':'polenta','lentejas':'lentejas','harina':'harina 000','pan_rallado':'pan rallado','pure_tomate':'pure de tomate','aceite':'aceite girasol','huevos':'huevos','leche':'leche entera','queso_cremoso':'queso cremoso','queso_rallado':'queso rallado','manteca':'manteca','crema':'crema de leche','tapas_tarta':'tapa tarta','tapas_empanada':'tapas empanadas','prepizza':'prepizza','pan_lactal':'pan lactal','atun':'atun','garbanzos':'garbanzos','porotos':'porotos','arvejas':'arvejas','choclo':'choclo','jamon':'jamon cocido','salchichas':'salchichas','picada':'carne picada','pollo':'pollo entero','pata_muslo':'pata muslo','suprema':'suprema pollo','bife':'nalga','guiso':'roast beef','cerdo':'bondiola cerdo','merluza':'filet merluza','papa':'papa','cebolla':'cebolla','zanahoria':'zanahoria','tomate':'tomate','zapallo':'zapallo anco','zapallito':'zapallito','morron':'morron','acelga':'acelga','espinaca':'espinaca congelada','lechuga':'lechuga','berenjena':'berenjena','ajo':'ajo','limon':'limon','batata':'batata','noquis':'ñoquis','caldo':'caldo verdura','tortillas':'tortillas rapiditas','chorizo':'chorizo','x_chorizo':'chorizo cerdo','asado':'asado','vacio':'vacio','matambre':'matambre','mayonesa':'mayonesa','pan_frances':'pan frances','x_baguette':'baguette','pan_pancho':'pan pancho','aceitunas':'aceitunas verdes','remolacha':'remolacha','pepino':'pepino','ravioles':'ravioles','ricota':'ricota','pan_hamburguesa':'pan hamburguesa','palta':'palta','pionono':'pionono','brocoli':'brocoli','repollo':'repollo','champinones':'champignones','cheddar':'queso cheddar','x_pollo':'pollo','x_muslo':'muslo','x_cerdo':'cerdo','x_zapallo':'zapallo','x_pizza':'pizza','x_carne':'carne novillo','x_paleta':'paleta novillo','x_huevos':'huevos blancos','x_salsa':'salsa filetto'}
SOLO=sys.argv[2].split(',') if len(sys.argv)>2 else list(Q)
def pedir(s,k):
    u=f"https://{S[s]}/api/catalog_system/pub/products/search?ft={urllib.parse.quote(Q[k])}&_from=0&_to=49"
    for a in range(2):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'QueComemos/1.0 (planificador de cenas gratuito)'}),timeout=12));L=[]
            for p in r:
                i=p['items'][0];v=i['sellers'][0];o=v['commertialOffer']
                if o['Price']>0 and o['AvailableQuantity']>0:L.append([p['productName'],o['Price'],i['measurementUnit'],i['unitMultiplier'],(p.get('categories')or[''])[0],i.get('ean'),p.get('link'),i['itemId'],v['sellerId']])
            return k,L,None
        except Exception as e:err=str(e)[:60];time.sleep(.5)
    return k,None,err
def run(s):
    f=f'{sys.argv[1]}/crudo_{s}.json'
    try:out=json.load(open(f,encoding='utf8'))
    except OSError:out={}
    err=[]
    with ThreadPoolExecutor(2) as ex:   # maximo 2 pedidos a la vez por sitio
        for k,L,e in ex.map(lambda k:pedir(s,k),SOLO):
            if e:err.append((k,e))
            else:out[k]=L
    # con muchos errores no se pisa nada: filtrar.py conserva los precios anteriores
    if len(err)<=len(SOLO)/5:json.dump(out,open(f,'w',encoding='utf8'),ensure_ascii=False)
    return s,sum(map(len,out.values())),[k for k in SOLO if not out.get(k)],err
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(run,S):print(*r)
