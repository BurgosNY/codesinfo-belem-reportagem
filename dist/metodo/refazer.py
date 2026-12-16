import argparse, collections, csv, json, sys, zipfile
from pathlib import Path
import numpy as np, pandas as pd, shapely as sh, pyogrio
from pyogrio.raw import read as read_raw
from shapely.ops import transform
from pyproj import Transformer, CRS
UF={'12':'AC','13':'AM','14':'RR','15':'PA','16':'AP','17':'TO','21':'MA','11':'RO','51':'MT'}
p=argparse.ArgumentParser()
p.add_argument('source',type=Path)
p.add_argument('out',type=Path)
p.add_argument('--ti',default='')
p.add_argument('--uc',default='')
p.add_argument('--qui',default='')
args=p.parse_args()
s=args.source
def geodata(file):
    f=s/file
    if f.suffix=='.zip':
        with zipfile.ZipFile(f) as z:
            shp=[n for n in z.namelist() if n.lower().endswith('.shp') and not n.startswith('__MACOSX')]
        if len(shp)!=1: raise RuntimeError((f,shp))
        f='/vsizip/'+str(f.resolve())+'/'+shp[0]
    info=pyogrio.read_info(f)
    _,_,wkb,_=read_raw(f,columns=[])
    geo=sh.from_wkb(wkb)
    if not info['crs']: raise ValueError(f'CRS ausente: {file}')
    if CRS(info['crs']).to_epsg()!=4326:
        conv=Transformer.from_crs(info['crs'],4326,always_xy=True)
        geo=sh.transform(geo,conv.transform,interleaved=False)
    geo=geo[~sh.is_missing(geo)&~sh.is_empty(geo)]
    print(file,len(geo),info['crs'],file=sys.stderr)
    return sh.make_valid(geo)
def hit(g,pts):
    if not len(g): raise ValueError('empty geometry')
    tree=sh.STRtree(pts)
    ix=tree.query(g,predicate='intersects')[1]
    m=np.zeros(len(pts),dtype=bool);m[ix]=True
    return m
def get_df():
    chunks=[]
    for m in range(1,13):
        file=s/'csv'/f'focos_mensal_br_2026{m:02}.csv'
        rows=[]
        for d in pd.read_csv(file,usecols=['id','lat','lon','satelite','data_hora_gmt','estado_id'],dtype={'estado_id':str},chunksize=250000):
            q=d.loc[(d.satelite=='AQUA_M-T') & (d.data_hora_gmt>='2026-01-01') &(d.data_hora_gmt<'2026-12-10')]
            rows.append(q)
        res=pd.concat(rows,ignore_index=True)
        assert res.id.notna().all() and len(res)>0
        print(m,len(res),res.data_hora_gmt.min(),res.data_hora_gmt.max(),file=sys.stderr)
        chunks.append(res)
    return pd.concat(chunks,ignore_index=True).drop_duplicates('id')
df=get_df(); n_br=len(df)
df=df[df.estado_id.isin(UF)].copy()
reg=geodata('legal.zip')
mask=hit(reg,sh.points(df.lon,df.lat));df=df[mask].reset_index(drop=True)
df['uf']=df.estado_id.map(UF);pts=sh.points(df.lon,df.lat)
available={'ti':bool(args.ti),'uc':bool(args.uc),'qui':bool(args.qui)}
for k,f in [(k,getattr(args,k)) for k in available]:
    df[k]=hit(geodata(f),pts) if f else False
df['any']=df[['ti','uc','qui']].any(axis=1)
df['overlap']=df[['ti','uc','qui']].sum(axis=1)>1
cols=['ti','uc','qui','any','overlap']
def stat(q):
    if not len(q): return dict(total=0,**{k:(0 if available.get(k,any(available.values())) else None) for k in cols})
    return dict(total=len(q),**{k:(int(q[k].sum()) if available.get(k,any(available.values())) else None) for k in cols})
states={u:stat(df[df.uf==u]) for u in UF.values()}
out=dict(total=stat(df),states=states,coverage=available,br=n_br,last=df.data_hora_gmt.max(),months=[int((df.data_hora_gmt.str.slice(5,7)==f'{m:02}').sum()) for m in range(1,13)])
by_layer={'total':'total','ti':'ti','uc':'uc','qui':'qui'}
def group_grid(q):
    q=q.assign(gx=np.floor(q.lon*7)/7+1/14,gy=np.floor(q.lat*7)/7+1/14)
    return [[round(lon,4),round(lat,4),len(g),*[int(g[k].sum()) for k in ['ti','uc','qui']]] for (lon,lat),g in q.groupby(['gx','gy'])]
out['grid']={u:group_grid(df[df.uf==u]) for u in UF.values()}
assert sum(sum(x[2] for x in g) for g in out['grid'].values())==len(df)
assert sum(x['total'] for x in states.values())==len(df)
for i,k in enumerate(['ti','uc','qui'],3):
    if available[k]:
        assert sum(sum(x[i] for x in g) for g in out['grid'].values())==out['total'][k]
assert out['total']['overlap']<=out['total']['any']
from shapely.geometry import shape
ne = json.loads((s/'states-ne.json').read_text())
regpoly=sh.union_all(reg)
out['shapes']={}
for feat in ne['features']:
    raw=feat['properties'].get('iso_3166_2') or ''
    u=raw.split('-')[-1]
    if not raw.startswith('BR-') or u not in states:continue
    g=sh.intersection(sh.make_valid(shape(feat['geometry'])),regpoly)
    g=sh.simplify(g,.035,preserve_topology=True)
    def parts(z):
        if z.geom_type=='Polygon':
            yield list(z.exterior.coords)
            for r in z.interiors: yield list(r.coords)
        elif hasattr(z,'geoms'):
            for h in z.geoms: yield from parts(h)
    out['shapes'][u]=[[[round(x,4),round(y,4)] for x,y in ring] for ring in parts(g) if len(ring)>3]
assert len(out['shapes'])==9
args.out.mkdir(exist_ok=True,parents=True)
(args.out/'dados-amazonia-09dez.js').write_text('window.FIRE_DATA='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
with (args.out/'focos-por-uf.csv').open('w') as f:
    w=csv.writer(f);w.writerow(['UF','Total de focos','Terras indígenas','Unidades de conservação','Territórios quilombolas','Em pelo menos uma camada disponível','Em 2 ou 3 camadas disponíveis']);w.writerows([u,*[row[k] for k in ['total']+cols]] for u,row in states.items())
print({k:v for k,v in out.items() if k not in ['shapes','grid']})

