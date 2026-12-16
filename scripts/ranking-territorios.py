"""Calcula focos por território em cima dos mesmos dados e critérios da publicação."""
import csv,json,sys,zipfile
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np,pandas as pd,shapely as sh,pyogrio
from pyogrio.raw import read
from pyproj import CRS, Transformer
base=Path(sys.argv[1]); attrs=Path(sys.argv[2])
with zipfile.ZipFile(base/'legal.zip') as z: shp=next(x for x in z.namelist() if x.lower().endswith('.shp'))
source='/vsizip/'+str((base/'legal.zip').resolve())+'/'+shp
info=pyogrio.read_info(source); geo=sh.from_wkb(read(source,columns=[])[2])
if CRS(info['crs']).to_epsg()!=4326: geo=sh.transform(geo,Transformer.from_crs(info['crs'],4326,always_xy=True).transform,interleaved=False)
geo=sh.make_valid(geo)
uf={'12':'AC','13':'AM','14':'RR','15':'PA','16':'AP','17':'TO','21':'MA','11':'RO','51':'MT'}
chunks=[]
for m in range(1,13):
 for a in pd.read_csv(base/'csv'/f'focos_mensal_br_2026{m:02}.csv',usecols=['id','lat','lon','satelite','data_hora_gmt','estado_id'],dtype={'estado_id':str},chunksize=250000):
  chunks.append(a[(a.satelite=='AQUA_M-T') & a.estado_id.isin(uf) & (a.data_hora_gmt>='2026-01-01') & (a.data_hora_gmt<'2026-12-10')])
d=pd.concat(chunks,ignore_index=True).drop_duplicates('id'); t=sh.STRtree(sh.points(d.lon,d.lat)); keep=np.unique(t.query(geo,predicate='intersects')[1]); d=d.iloc[keep].reset_index(drop=True)
assert len(d)==95684
t=sh.STRtree(sh.points(d.lon,d.lat)); states=[uf[x] for x in d.estado_id]
region=sh.union_all(sh.simplify(geo,.004,preserve_topology=True));region=sh.make_valid(sh.simplify(region,.004,preserve_topology=True));sh.prepare(region)
uc={int(x['objectid']):x for x in json.loads((attrs/'uc.json').read_text())}
if (attrs/'ti.json').exists():
 ti={str(x['attributes']['terrai_cod']):x['attributes']['terrai_nom'] for x in json.loads((attrs/'ti.json').read_text()).get('features',[])}
else: ti={}
def rings(x):
 if x.geom_type=='Polygon' and not x.is_empty:
  yield x.exterior.coords
  for r in x.interiors: yield r.coords
 elif hasattr(x,'geoms'):
  for g in x.geoms: yield from rings(g)
def path(a): return ''.join('M'+'L'.join(f'{(x+75)*21+34:.2f},{(6.4-y)*21+12:.2f}' for x,y,*_ in r)+'Z' for r in rings(a))
def src(x):
 t=str(x or '').strip()
 return t if t not in ('0','0.0','-','None','') else ''
def props(k,p):
 if k=='ti':
  ref=src(p['terrai_cod']) or 'FID:'+str(p['fid'])
  return ref,src(ti.get(ref)) or src(p['terrai_nom'])
 if k=='uc':
  z=uc[int(p['objectid'])]
  return src(z['cd_cnuc']) or src(z['uc_id']) or 'OID:'+str(p['objectid']),src(z['nome_uc'])
 # Códigos quilombolas do Incra, quando válidos; na falta, não funde homônimos por suposição.
 return (p['cd_uf']+':'+src(p['cd_quilomb']) if p['cd_uf'] and src(p['cd_quilomb']) else 'OID:'+str(p['objectid'])),src(p['nm_comunid'])
out={}; expected={'ti':9367,'uc':11712,'qui':464}
for k,fn in [('ti','ti-sgb.geojson'),('uc','uc-ibama-ampliado.geojson'),('qui','qui.geojson')]:
 f=json.loads((base/fn).read_text())['features']; gs=sh.make_valid(sh.from_geojson([json.dumps(a['geometry']) if a['geometry'] else None for a in f]))
 pair=t.query(gs,predicate='intersects'); assert len(set(map(int,pair[1])))==expected[k]
 buckets=defaultdict(set); names={}; shapes=defaultdict(list)
 for i,a in enumerate(f):
  ref,label=props(k,a['properties']); names[ref]=label or names.get(ref) or f'Nome ausente no cadastro ({ref})'
  g=gs[i]; 
  if g is None or g.is_empty: continue
  s=sh.simplify(g,.008,preserve_topology=True)
  if sh.intersects(region,s):
   p=path(sh.intersection(s,region))
   if p: shapes[ref].append(p)
 for i,j in zip(*pair):
  ref,_=props(k,f[i]['properties']); buckets[ref].add(int(j))
 out[k]=[[ref,names[ref],len(buckets[ref]),dict(Counter(states[j] for j in buckets[ref])),shapes[ref]] for ref in set(shapes)|set(buckets)]
 out[k].sort(key=lambda x:(-x[2],x[1].casefold(),x[0]))
 print(k,len(out[k]),[r[:4] for r in out[k][:7]],flush=True)
Path('dist/territorios.js').write_text('window.TERRITORIOS='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
with open('dist/focos-por-territorio.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['Categoria','Identificador da base','Nome no cadastro','Detecções únicas no território',*uf.values()])
 for k,rows in out.items():
  for ref,label,n,states,_ in rows:w.writerow([{'ti':'Terra indígena','uc':'Unidade de conservação','qui':'Território quilombola'}[k],ref,label,n,*[states.get(x,0) for x in uf.values()]])
