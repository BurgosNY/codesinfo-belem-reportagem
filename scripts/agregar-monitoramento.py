"""Materializa somente agregados, sem publicar as respostas originais."""
from pathlib import Path
from collections import Counter, defaultdict
import json, sys, datetime as dt
import openpyxl
book=openpyxl.load_workbook(sys.argv[1],data_only=True,read_only=True)
rows=iter(book.worksheets[0].values); next(rows)
counts=defaultdict(list)
dates=[]
for r in rows:
 if not r[6] or not str(r[1]).strip().lower().startswith('sim, autoriz'): continue
 city=str(r[6]).strip()
 if city=='SS. da Boa Vista': city='São Sebastião da Boa Vista'
 counts[city].append([str(x or '').strip() for x in r[7:24]])
 if isinstance(r[0],(dt.datetime,dt.date)): dates.append(r[0].date() if isinstance(r[0],dt.datetime) else r[0])
def tally(rs):
 return [[Counter(r[i] for r in rs).get(x,0) for x in ('Sim','Não','Não sei dizer')] for i in range(17)]
all_rows=sum(counts.values(),[])
assert len(all_rows)==72 and len(counts)==15
# Não expõe municípios com menos de cinco respostas nem expõe informação individual.
towns={k:{'n':len(v),'t':tally(v)} for k,v in counts.items() if len(v)>=5}
data=dict(n=len(all_rows),m=len(counts),globalAnswers=tally(all_rows),towns=towns,covered=sorted(counts))
Path('dist/marajo/planilha-agregada.js').write_text('window.MARAJO_AMOSTRA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print('respostas autorizadas',len(all_rows),'municipios',len(counts),'municipios com pelo menos cinco',len(towns),'datas dos registros',min(dates),max(dates))
