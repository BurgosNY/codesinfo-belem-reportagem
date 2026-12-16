import json, sys, zipfile
from pathlib import Path
import shapely as sh
import pyogrio
from pyogrio.raw import read
from pyproj import CRS,Transformer
base=Path(sys.argv[1]).resolve()
def load(name):
 f=base/name
 if f.suffix=='.zip':
  with zipfile.ZipFile(f) as z: n=next(n for n in z.namelist() if n.lower().endswith('.shp') and not n.startswith('__MACOSX'))
  p='/vsizip/'+str(f)+'/'+n
 else:p=str(f)
 crs=pyogrio.read_info(p)['crs']
 _,_,w,_=read(p,columns=[]);g=sh.from_wkb(w)
 if CRS(crs).to_epsg()!=4326:g=sh.transform(g,Transformer.from_crs(crs,4326,always_xy=True).transform,interleaved=False)
 return sh.make_valid(g[~sh.is_missing(g)&~sh.is_empty(g)])
def rings(g):
 if g.geom_type=='Polygon' and not g.is_empty:
  yield g.exterior.coords
  for r in g.interiors:yield r.coords
 elif hasattr(g,'geoms'):
  for h in g.geoms:yield from rings(h)
region=sh.simplify(sh.union_all(sh.simplify(load('legal.zip'),.004,preserve_topology=True)),.004,preserve_topology=True);sh.prepare(region)
out={}
for k,name in [('ti','ti-sgb.geojson'),('uc','uc-ibama-ampliado.geojson'),('qui','qui.geojson')]:
 a=sh.simplify(load(name),.008,preserve_topology=True); a=a[sh.intersects(region,a)]; a=sh.intersection(a,region)
 # One SVG path per source feature preserves overlapping features and leaves holes open.
 out[k]=[''.join('M'+'L'.join(f'{(x+75)*21+34:.2f},{(6.4-y)*21+12:.2f}' for x,y,*_ in r)+'Z' for r in rings(g)) for g in a]
 out[k]=[x for x in out[k] if x];print(k,len(out[k]));assert out[k]
Path('dist/territorios.js').write_text('window.REGIOES_FOGO='+json.dumps(out,separators=(',',':'))+';\n')
