(()=>{
const $=id=>document.getElementById(id), mode=$('embed-modo'),uf=$('embed-uf'),cat=$('embed-categoria'),type=$('embed-tipo'),out=$('embed-codigo');
for(const op of $('uf').options)if(op.value)uf.append(op.cloneNode(true));
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const names={artigo:'Onde o fogo aparece: reportagem',mapa:'Onde o fogo aparece: mapa',graficos:'Onde o fogo aparece: gráficos'};
function update(){
 const url=new URL('/',location.origin);
 if(type.value!=='link'||mode.value!=='artigo')url.searchParams.set('embed',mode.value);
 if(uf.value)url.searchParams.set('uf',uf.value);
 if(cat.value!=='total')url.searchParams.set('categoria',cat.value);
 const h={artigo:1120,mapa:840,graficos:1120}[mode.value];
 const title=escape(names[mode.value]+(uf.value?' · '+uf.value:''));
 out.value=type.value==='link'?url.href:'<iframe src="'+escape(url.href)+'" title="'+title+'" width="900" height="'+h+'" loading="lazy" style="'+(type.value==='responsivo'?'display:block;width:100%;max-width:100%;':'')+'border:0"></iframe>';
 $('embed-preview').href=url.href;$('embed-resposta').textContent='';
}
for(const input of [mode,uf,cat,type])input.addEventListener('change',update);
$('embed-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(out.value);$('embed-resposta').textContent='Copiado.';}catch{out.focus();out.select();if(document.execCommand&&document.execCommand('copy'))$('embed-resposta').textContent='Copiado.';else $('embed-resposta').textContent='Código selecionado. Use o comando de copiar do seu dispositivo.';}});
update();
})();
