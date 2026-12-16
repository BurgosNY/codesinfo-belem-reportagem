(()=>{
 const b=window.BOLETIM_MARAJO,d=window.MARAJO_CAR,a=window.MARAJO_AMOSTRA;if(!b||!d||!a)return;
 const $=id=>document.getElementById(id),svg=$('community-svg'),city=$('com-city'),sel=$('com-ind'),source=$('com-source'),ns='http://www.w3.org/2000/svg';
 const names=Object.fromEntries(b.ids.map((id,i)=>[id,b.names[i]]));city.append(new Option('Todos os municípios',''),...b.ids.map(v=>new Option(names[v],v)));
 sel.append(...b.indicators.map((x,i)=>new Option(x.label,i)));sel.value='2';
 const box=[Infinity,Infinity,-Infinity,-Infinity];for(const r of Object.values(d.shapes).flat())for(const [x,y] of r){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)}
 const k=Math.min(620/(box[2]-box[0]),528/(box[3]-box[1]));
 const xy=(x,y)=>[(x-box[0])*k+(680-(box[2]-box[0])*k)/2,(box[3]-y)*k+(580-(box[3]-box[1])*k)/2].map(q=>q.toFixed(2));
 const paths={};
 for(const id of b.ids){
  const e=document.createElementNS(ns,'path');const title=document.createElementNS(ns,'title');e.append(title);
  const p=d.shapes[id].map(r=>r.map((v,i)=>(i?'L':'M')+xy(...v).join(',')).join('')+'Z').join('');
  for(const [key,val] of Object.entries({d:p,stroke:'#6e826e','fill-rule':'evenodd',role:'button',tabindex:'0','aria-pressed':'false'}))e.setAttribute(key,val);
  const choose=()=>{city.value=city.value===String(id)?'':id;render()};e.addEventListener('click',choose);e.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose()}});
  paths[id]=e;svg.append(e);
 }
 const color=x=>x==null?'#dadbd6':x===0?'#e4d9ac':x<=3?'#b7cca1':x<=7?'#79a573':'#3e7451';
 const phrase=x=>x===0?'não identificado no boletim':x===1?'um território com relato':x+' territórios com relato';
 function render(){
  const index=+sel.value,v=b.indicators[index],id=city.value,area=names[id],sheet=source.value==='planilha',few='Sem amostra municipal publicável nesta planilha (menos de cinco respostas ou sem registros).';
  const chosen=a.towns[area],covered=new Set(a.covered);$('com-heading').textContent=(area||'Marajó')+' · '+v.label;
  $('com-note').textContent=sheet?'Entre as respostas autorizadas nesta planilha. Dados municipais detalhados são mostrados a partir de cinco respostas. Nenhuma resposta na planilha não significa ausência do impacto.':'Boletim 01, p. '+v.page+' · '+v.period+'. '+(v.total!==v.soma?'O total informado é '+v.total+'; a soma das linhas municipais é '+v.soma+'.':'Cada valor conta territórios com relato.');
  $('com-legend').textContent=sheet?'Lilás: há respostas, detalhe protegido. Cinza: sem resposta nesta planilha. Verde: número de respostas “sim”.':'Amarelo claro: não identificado. A intensidade de verde representa o número de territórios com relato.';
  if(sheet){const t=id?chosen?.t[index]:a.globalAnswers[index],n=id?chosen?.n:a.n;$('com-result').textContent=t?t[0]+' “sim” de '+n+' respostas (não: '+t[1]+'; não souberam dizer: '+t[2]+').':(covered.has(area)?'Há respostas autorizadas neste município, mas o detalhe não é exibido por ter menos de cinco.':'Não há respostas autorizadas deste município nesta planilha. Confira o boletim publicado no seletor de fonte.')}
  else $('com-result').textContent=id?phrase(v.values[b.ids.indexOf(+id)])+'.':v.total+' territórios em '+v.municipios+' municípios no boletim.';
  for(const [i,u] of b.ids.entries()){
   const p=paths[u],t=a.towns[names[u]],c=sheet?t?.t[index][0]:v.values[i];
   p.setAttribute('fill',sheet&&c==null?(covered.has(names[u])?'#b8a5d6':'#dadbd6'):color(c));p.setAttribute('aria-pressed',String(id===String(u)));
   const text=names[u]+': '+(sheet?(c==null?(covered.has(names[u])?'há respostas, detalhe protegido':'sem resposta nesta planilha'):c+' respostas “sim” de '+t.n):phrase(c));p.setAttribute('aria-label',text);p.firstChild.textContent=text;
  }
 }
 for(const x of [source,city,sel])x.addEventListener('change',render);render();
})();
