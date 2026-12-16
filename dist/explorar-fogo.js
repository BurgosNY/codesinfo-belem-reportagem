(()=>{const d=window.FIRE_DATA;if(!d)return;const $=id=>document.getElementById(id), fmt=n=>n==null?'—':new Intl.NumberFormat('pt-BR').format(n);
const names={AC:'Acre',AM:'Amazonas',RR:'Roraima',PA:'Pará',AP:'Amapá',TO:'Tocantins',MA:'Maranhão',RO:'Rondônia',MT:'Mato Grosso'};
const layers={total:'todos os focos',ti:'em terras indígenas',uc:'em unidades de conservação',qui:'em territórios quilombolas'};
const i={total:2,ti:3,uc:4,qui:5}, cols={total:'#9b3f16',ti:'#b76416',uc:'#167652',qui:'#553b91'};
const labels={AC:[-70.6,-9.2],AM:[-64,-4.5],RR:[-61,2.15],PA:[-52.8,-4.3],AP:[-52.05,1.2],TO:[-48.2,-9.5],MA:[-45.8,-4.4],RO:[-63,-10.9],MT:[-55.8,-12.4]};
const svg=$('svg'), ns='http://www.w3.org/2000/svg', make=(t,o)=>{const e=document.createElementNS(ns,t); Object.entries(o).forEach(([k,v])=>e.setAttribute(k,v));return e;};
const screen=(x,y)=>[((x+75)*21+34).toFixed(2),((6.4-y)*21+12).toFixed(2)];
const territoryData=window.TERRITORIOS||{};
const args=new URLSearchParams(location.search);const view=args.get('embed');const allowedViews=['artigo','mapa','graficos'];if(allowedViews.includes(view))document.body.dataset.embed=view;
let manual=allowedViews.includes(view)||args.has('uf')||args.has('categoria');let active=null;
const shapes=make('g',{}), overlays=make('g',{class:'territory-footprint'}), dots=make('g',{}), labelsSvg=make('g',{});const defs=make('defs',{}),clip=make('clipPath',{id:'recorte-uf'}),clipShape=make('path',{'clip-rule':'evenodd'});clip.append(clipShape);defs.append(clip);svg.append(defs,shapes,overlays,dots,labelsSvg);
const territories={}, line={ti:'#8a4e13',uc:'#145d49',qui:'#472b82'};
const areaNames={ti:'Áreas da base de terras indígenas (Funai)',uc:'Áreas da base de unidades de conservação (CNUC)',qui:'Áreas da base de territórios quilombolas (Incra)'};
const territoryNote=$('territorio-selecionado');
function pick(key,row){
 const same=active&&active.key===key&&active.row===row;active=same?null:{key,row};render();
}
for(const [key,rows] of Object.entries(territoryData)){
 const group=make('g',{'data-territory':key,display:'none'});
 for(const row of rows)for(const p of row[4]){
   const shape=make('path',{d:p,fill:cols[key],'fill-opacity':'.29',stroke:line[key],'stroke-opacity':'.66','stroke-width':key==='qui'?'.85':'.55','fill-rule':'evenodd',class:'territory-shape',role:'button','aria-label':row[1]});
   const title=make('title',{});title.textContent=row[1];shape.append(title);shape.addEventListener('click',()=>{manual=true;pick(key,row)});
   shape.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();manual=true;pick(key,row);}});
   shape.__territory=row;group.append(shape);
 }
 overlays.append(group);territories[key]=group;
}
for(const [uf,rings] of Object.entries(d.shapes)){
 const path=make('path',{class:'land',d:rings.map(r=>r.map((p,k)=>(k?'L':'M')+screen(...p).join(',')).join('')+'Z').join(''),'fill-rule':'evenodd','data-map-uf':uf});
 path.addEventListener('click',()=>{manual=true;active=null;$('uf').value=$('uf').value===uf?'':uf;render()});shapes.append(path);
 const [x,y]=screen(...labels[uf]), t=make('text',{class:'uf-label',x,y,'text-anchor':'middle'});t.textContent=uf;labelsSvg.append(t);
}
const order=Object.entries(d.states).sort((a,b)=>b[1].total-a[1].total);
for(const [uf,st] of order){
 const o=document.createElement('option');o.value=uf;o.textContent=names[uf];$('uf').append(o);
 const li=document.createElement('li'),b=document.createElement('button'), code=document.createElement('span'), bar=document.createElement('span'), val=document.createElement('span');
 code.textContent=uf;bar.className='bar';bar.style.width=Math.round(st.total/order[0][1].total*58)+'%';val.className='val';val.textContent=fmt(st.total);b.type='button';b.setAttribute('aria-label',names[uf]+': '+fmt(st.total)+' focos');b.append(code,bar,val);b.addEventListener('click',()=>{manual=true;active=null;$('uf').value=uf;render()});li.append(b);$('ranks').append(li);
}
for(const [uf, st] of [...order,['Total',d.total]]){
 const r=document.createElement('tr'), th=document.createElement('th');th.scope='row';th.textContent=uf;r.append(th);
 for(const k of ['total','ti','uc','qui']){const td=document.createElement('td');td.textContent=fmt(st[k]);r.append(td);} $('rows').append(r);
}
for(const k of ['ti','uc','qui']){
 const yes=d.coverage[k], option=$('layer').querySelector('[value="'+k+'"]');
 if(!yes){option.disabled=true;option.textContent+=' · a conferir';document.querySelector('[data-choose="'+k+'"]').disabled=true;}
 $(k+'-story').textContent=yes?fmt(d.total[k])+' focos coincidem com os limites '+(k==='ti'?'das terras indígenas':k==='uc'?'das unidades de conservação':'de territórios quilombolas')+' da base usada.'+(k==='uc'&&d.total.overlap?' No conjunto das três camadas, '+fmt(d.total.overlap)+' focos coincidem com mais de uma categoria.':''):'O cruzamento desta camada ainda não foi concluído com uma base verificada. Por isso, não mostramos contagem nesta versão.';
}
$('uc-method').textContent=d.coverage.uc?'Unidades de conservação: polígonos do CNUC/MMA publicados pelo Ibama. O metadado da camada registra consulta de agosto de 2023; não confirmamos atualizações posteriores.':'Unidades de conservação: camada CNUC/MMA ainda não incluída. A falta de contagem não significa ausência de focos.';
$('region-n').textContent=fmt(d.total.total);$('state-insight').textContent=names[order[0][0]]+' registra o maior total entre as UFs no recorte: '+fmt(order[0][1].total)+' detecções.';
function render(){
 const u=$('uf').value,k=$('layer').value,n=(u?d.states[u]:d.total)[k];
 $('map-title').textContent=u?names[u]:'Amazônia Legal';$('map-n').textContent=n==null?'Camada pendente':fmt(n)+' focos';
 svg.querySelector('title').textContent=(u?names[u]:'Amazônia Legal')+': '+fmt(n)+' focos ('+layers[k]+'), agrupados em células.';
 for(const a of shapes.children){a.classList.toggle('selected',a.dataset.mapUf===u);a.classList.toggle('dim',!!u&&a.dataset.mapUf!==u);}
 for(const [key,group] of Object.entries(territories)){
   group.setAttribute('display',key===k?'inline':'none');
   for(const p of group.children){p.setAttribute('tabindex',key===k&&(!u||p.__territory[3][u]>0)?'0':'-1');p.classList.toggle('territory-active',!!active&&active.key===key&&active.row===p.__territory);}
 }
 territoryNote.hidden=!active||active.key!==k;
 if(!territoryNote.hidden){const row=active.row;territoryNote.textContent=row[1]+' · '+fmt(u?(row[3][u]||0):row[2])+' detecções'+(u?' em '+names[u]:' no recorte da Amazônia Legal');}
 rank(u,k);
 const key=$('area-key');key.hidden=!territories[k];key.textContent=territories[k]?'▧ '+areaNames[k]+'.':'';key.style.color=line[k]||'';
 if(u){const p=Array.from(shapes.children).find(a=>a.dataset.mapUf===u);clipShape.setAttribute('d',p.getAttribute('d'));overlays.setAttribute('clip-path','url(#recorte-uf)');}else overlays.removeAttribute('clip-path');
 const g=document.createDocumentFragment();for(const arr of (u?[d.grid[u]]:Object.values(d.grid)))for(const row of arr){
   const c=row[i[k]];if(!c)continue;const [cx,cy]=screen(row[0],row[1]);g.append(make('circle',{class:'fire-dot',cx,cy,r:Math.min(10.5,1+Math.sqrt(c)*.6).toFixed(2),fill:cols[k],opacity:c>5?'.68':'.56'}));
 }dots.replaceChildren(g);
}
const categoryNames={ti:'Terras indígenas',uc:'Unidades de conservação',qui:'Territórios quilombolas'};
function rank(uf,k){
 const cards=[];
 for(const key of (k==='total'?['ti','uc','qui']:[k])){
  const data=(territoryData[key]||[]).map(r=>[r,uf?(r[3][uf]||0):r[2]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0][1].localeCompare(b[0][1],'pt-BR')).slice(0,8);
  const card=document.createElement('article'), h=document.createElement('h3');h.textContent=categoryNames[key]+(uf?' · '+uf:'');card.className='ranking-card';card.append(h);
  const list=document.createElement('ol');
  for(const [row,n] of data){
   const li=document.createElement('li'),b=document.createElement('button'),label=document.createElement('span'),v=document.createElement('strong'),meter=document.createElement('span'),bar=document.createElement('i');
   b.type='button';label.textContent=row[1];v.textContent=fmt(n);meter.className='rank-meter';meter.setAttribute('aria-hidden','true');bar.style.width=100*n/data[0][1]+'%';meter.append(bar);
   b.addEventListener('click',()=>{if(view==='graficos'){const dest=new URL(location.href);dest.searchParams.set('embed','mapa');dest.searchParams.set('categoria',key);dest.searchParams.set('territorio',row[0]);dest.hash='explorar';window.open(dest,'_blank','noopener');return;}manual=true;$('layer').value=key;active=null;pick(key,row);$('explorar').scrollIntoView({behavior:'smooth'});});
   b.append(label,v,meter);li.append(b);list.append(li);
  }
  if(data.length)card.append(list);else{const p=document.createElement('p');p.textContent='Nenhuma detecção no recorte selecionado.';card.append(p);}
  cards.push(card);
 }
 $('ranking-cards').replaceChildren(...cards);
}
for(const id of ['uf','layer'])$(id).addEventListener('change',()=>{manual=true;active=null;render()});
for(const b of document.querySelectorAll('[data-choose]'))b.addEventListener('click',()=>{manual=true;active=null;$('layer').value=b.dataset.choose;$('uf').value='';render()});
let last='';if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>{if(manual)return;for(const entry of entries){if(!entry.isIntersecting)continue;const k=entry.target.dataset.step;if(k===last)continue;last=k;if(k==='state'||(k!=='total'&&!d.coverage[k]))continue;active=null;$('layer').value=k;$('uf').value='';render();}},{rootMargin:'-46% 0px -42% 0px'});for(const s of document.querySelectorAll('.step'))io.observe(s);}
const requestedUF=args.get('uf'), requestedCat=args.get('categoria');if(names[requestedUF])$('uf').value=requestedUF;if(categoryNames[requestedCat]&&d.coverage[requestedCat])$('layer').value=requestedCat;
if(requestedCat){const row=(territoryData[requestedCat]||[]).find(r=>r[0]===args.get('territorio'));if(row)active={key:requestedCat,row};}
const findings=[
 fmt(d.total.total)+' detecções na Amazônia Legal; o Pará teve '+fmt(d.states.PA.total)+', o maior total estadual no recorte.',
 fmt(d.total.ti)+' detecções coincidiram com terras indígenas mapeadas; '+fmt(d.total.uc)+' com unidades de conservação; '+fmt(d.total.qui)+' com territórios quilombolas.',
 fmt(d.total.overlap)+' detecções coincidiram com mais de uma categoria; não são novos focos.'
];
for(const [k,key] of Object.entries(categoryNames)){const rows=territoryData[k]||[];if(!rows.length)continue;const leading=rows.filter(r=>r[2]===rows[0][2]);findings.push(key+': '+leading.map(r=>r[1]).join(' e ')+' '+(leading.length>1?'lideraram':'liderou')+' a contagem no cadastro, com '+fmt(rows[0][2])+' detecções'+(leading.length>1?' cada':'')+'.');}
for(const f of findings){const li=document.createElement('li');li.textContent=f;$('lista-achados').append(li);}
if(view==='graficos')$('chart-filters').append(document.querySelector('.map-tools'));
render();})();
