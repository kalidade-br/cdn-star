javascript:(()=>{
if(window.__LEXPRO){window.__LEXPRO.toggle();return}
const D=document,W=window,MAX=1500,items=[],byURL=new Map(),seen=new Set();
const root=D.createElement('div');root.id='__lexpro_root';root.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:none';const sh=root.attachShadow({mode:'open'});D.documentElement.appendChild(root);
const state={selected:null,filter:'',type:'',method:'',panel:true};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function add(url,type,method='GET',status='',response='',contentType=''){
if(!url)return null;let u;try{u=new URL(url,W.location.href).href}catch{return null}
if(!/^https?:|^wss?:/i.test(u))return null;
let x=byURL.get(u);
if(x){x.typeSet.add(type);x.method=method||x.method;x.status=status||x.status;if(response)x.response=String(response).slice(0,50000);if(contentType)x.contentType=contentType;x.count++;x.time=new Date().toLocaleTimeString();render();return x}
x={id:Math.random().toString(36).slice(2),url:u,type, typeSet:new Set([type]),method,status,response:String(response||'').slice(0,50000),contentType,count:1,time:new Date().toLocaleTimeString()};
byURL.set(u,x);items.unshift(x);if(items.length>MAX){const old=items.pop();byURL.delete(old.url)}render();return x
}
const css=`*{box-sizing:border-box}#float{position:fixed;top:12px;left:12px;width:54px;height:54px;border-radius:16px;background:#101827;border:1px solid #20d6a0;color:#20e6ae;display:grid;place-items:center;font-size:23px;cursor:move;pointer-events:auto;box-shadow:0 5px 25px #0009;touch-action:none;user-select:none}#panel{position:fixed;top:76px;left:12px;width:min(900px,calc(100vw - 24px));height:min(690px,calc(100vh - 90px));min-width:300px;min-height:280px;max-width:calc(100vw - 10px);max-height:calc(100vh - 10px);background:#0b1120;color:#e5edf8;border:1px solid #263c54;border-radius:13px;box-shadow:0 15px 60px #000b;display:flex;flex-direction:column;overflow:hidden;resize:both;pointer-events:auto;font:13px Arial,sans-serif}#head{height:48px;min-height:48px;background:#111d30;border-bottom:1px solid #293b52;display:flex;align-items:center;justify-content:space-between;padding:0 12px;cursor:move;touch-action:none;user-select:none}.brand{font-size:15px;font-weight:800;color:#38e4b0}.btn{background:#17273a;color:#dce9f7;border:1px solid #344b63;border-radius:6px;padding:7px 10px;cursor:pointer;font-size:12px}.btn:hover{background:#23405a}.close{background:#702d3c}#tools{display:flex;gap:7px;padding:9px;flex-wrap:wrap;background:#0d1727;border-bottom:1px solid #293b52}input,select{background:#101c2d;border:1px solid #354a63;color:#e8f0fa;border-radius:6px;padding:8px;min-width:0}#search{flex:1;min-width:120px}#stats{display:flex;gap:14px;padding:9px 12px;color:#91a7bd;border-bottom:1px solid #26384e;flex-wrap:wrap;font-size:11px}#body{display:flex;flex:1;min-height:0}#list{width:53%;min-width:120px;overflow:auto;border-right:1px solid #26384e}#detail{flex:1;min-width:0;overflow:auto;padding:12px}.item{padding:10px;border-bottom:1px solid #1d3045;cursor:pointer;overflow:hidden}.item:hover,.item.active{background:#172a3e}.url{word-break:break-all;color:#8fe6cf;font-size:12px;line-height:1.5}.meta{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap;color:#8da2b9;font-size:10px}.tag{background:#1d354a;color:#8cebcf;border-radius:4px;padding:3px 5px}.good{color:#55dfa0}.bad{color:#ff7788}pre{white-space:pre-wrap;word-break:break-word;background:#080e18;padding:10px;border-radius:7px;max-height:360px;overflow:auto;color:#c5d7e8;font-size:11px}#preview{width:100%;height:300px;border:1px solid #344b63;border-radius:7px;background:white}h3{font-size:13px;color:#4ee5b4;margin:15px 0 7px}.small{font-size:11px;color:#92a5bb;word-break:break-all}#foot{padding:7px 12px;background:#101b2c;border-top:1px solid #293b52;color:#829ab2;font-size:10px}@media(max-width:550px){#panel{width:calc(100vw - 12px);height:calc(100vh - 82px);left:6px!important;top:76px!important}#list{width:45%}#detail{padding:8px}#tools{gap:5px}#head{padding:0 8px}}`;
sh.innerHTML=`<style>${css}</style><div id="float" title="Arraste para mover • Clique para abrir">🔗</div><div id="panel"><div id="head"><span class="brand">◈ LINK EXTRACTOR PRO X</span><div><button class="btn" id="min">—</button> <button class="btn close" id="close">✕</button></div></div><div id="tools"><input id="search" placeholder="Pesquisar URL, domínio ou resposta..."><select id="type"><option value="">Todos os tipos</option></select><select id="method"><option value="">Todos os métodos</option><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option><option>WS</option></select><button class="btn" id="copy">Copiar URLs</button><button class="btn" id="export">Exportar JSON</button><button class="btn" id="clear">Limpar</button></div><div id="stats"></div><div id="body"><div id="list"></div><div id="detail"><div class="small">Selecione uma URL para ver detalhes e resposta.</div></div></div><div id="foot">Apenas esta aba • URLs únicas • Requisições monitoradas após iniciar o favorito</div></div>`;
const $=id=>sh.getElementById(id),panel=$('panel'),float=$('float');
const setPanel=v=>{state.panel=!!v;panel.style.display=state.panel?'flex':'none';float.style.display='grid'};
$('close').onclick=e=>{e.stopPropagation();setPanel(false)};$('min').onclick=e=>{e.stopPropagation();setPanel(false)};
$('search').oninput=e=>{state.filter=e.target.value.toLowerCase();render()};
$('type').onchange=e=>{state.type=e.target.value;render()};$('method').onchange=e=>{state.method=e.target.value;render()};
$('clear').onclick=()=>{items.length=0;byURL.clear();state.selected=null;render()};
$('copy').onclick=()=>navigator.clipboard?.writeText(items.map(x=>x.url).join('\n'));
$('export').onclick=()=>{const blob=new Blob([JSON.stringify(items.map(x=>({...x,type:[...x.typeSet]})),null,2)],{type:'application/json'});download(blob,'link-extractor.json')};
function download(blob,name){const a=D.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function render(){
const types=[...new Set(items.flatMap(x=>[...x.typeSet]))],sel=$('type'),old=state.type;
sel.innerHTML='<option value="">Todos os tipos</option>'+types.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');sel.value=old;
const filtered=items.filter(x=>(!state.filter||(x.url+' '+x.response+' '+[...x.typeSet].join(' ')).toLowerCase().includes(state.filter))&&(!state.type||x.typeSet.has(state.type))&&(!state.method||x.method===state.method));
$('stats').innerHTML=`<span>URLs únicas: <b>${items.length}</b></span><span>Exibidas: ${filtered.length}</span><span>Tipos: ${types.length}</span><span>Requisições repetidas atualizadas: ${items.reduce((n,x)=>n+x.count-1,0)}</span>`;
$('list').innerHTML=filtered.map(x=>`<div class="item ${state.selected===x.id?'active':''}" data-id="${x.id}"><div class="url">${esc(x.url)}</div><div class="meta"><span class="tag">${esc([...x.typeSet].join(', '))}</span><span>${esc(x.method)}</span><span class="${Number(x.status)>=400?'bad':'good'}">${esc(x.status||'Pendente')}</span><span>${x.count}x</span><span>${esc(x.time)}</span></div></div>`).join('')||'<div class="item">Nenhuma URL encontrada.</div>';
[...$('list').querySelectorAll('.item[data-id]')].forEach(el=>el.onclick=()=>{state.selected=el.dataset.id;render()});
const x=items.find(x=>x.id===state.selected);if(!x){$('detail').innerHTML='<div class="small">Selecione uma URL na lista.</div>';return}
$('detail').innerHTML=`<div class="small">${esc([...x.typeSet].join(', '))} • ${esc(x.method)} • ${esc(x.time)} • Capturada ${x.count} vez(es)</div><h3>URL completa</h3><div class="url">${esc(x.url)}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="open">Abrir URL</button><button class="btn" id="copyone">Copiar</button><button class="btn" id="prev">Preview</button></div><h3>Status da resposta</h3><div>${esc(x.status||'Não disponível')}</div><h3>Content-Type</h3><div class="small">${esc(x.contentType||'Não informado')}</div><h3>Resposta / dados capturados</h3><pre>${esc(x.response||'Nenhum conteúdo de resposta disponível.')}</pre><div id="previewArea"></div>`;
$('open').onclick=()=>W.open(x.url,'_blank','noopener');$('copyone').onclick=()=>navigator.clipboard?.writeText(x.url);
$('prev').onclick=()=>{const area=$('previewArea');area.innerHTML='';if(!/^https?:/i.test(x.url)){area.textContent='Preview indisponível.';return}const f=D.createElement('iframe');f.id='preview';f.sandbox='allow-scripts allow-forms';f.referrerPolicy='no-referrer';f.src=x.url;area.appendChild(f)};
}
function scan(){
D.querySelectorAll('*').forEach(el=>{for(const a of ['href','src','action','data','poster','data-src','data-url','data-href','data-link']){const v=el.getAttribute(a);if(v)add(v,el.tagName+'/'+a)}for(const a of ['srcset']){const v=el.getAttribute(a);if(v)v.split(',').forEach(s=>add(s.trim().split(/\s+/)[0],'srcset'))}const st=el.getAttribute('style')||'';for(const m of st.matchAll(/url\(['"]?([^'"()]+)['"]?\)/gi))add(m[1],'CSS')});
try{performance.getEntriesByType('resource').forEach(e=>add(e.name,'Network/Resource'))}catch{}
try{D.querySelectorAll('script').forEach(s=>{const re=/(https?:\/\/[^"'`\s<>]+|\/[A-Za-z0-9_./-]+\.(?:php|asp|jsp|json|xml|js|css|png|jpg|svg)(?:\?[^"'`\s]*)?)/gi;for(const m of (s.textContent||'').matchAll(re))add(m[0],'JS-Code')})}catch{}
}
scan();
if(W.fetch){const original=W.fetch;W.fetch=function(...args){const input=args[0],url=typeof input==='string'?input:input?.url,method=args[1]?.method||input?.method||'GET',item=add(url,'FETCH',method,'Pendente');return original.apply(this,args).then(async response=>{if(item){item.status=response.status+' '+response.statusText;item.contentType=response.headers.get('content-type')||'';try{item.response=/text|json|xml|javascript|html|svg|urlencoded/i.test(item.contentType)?(await response.clone().text()).slice(0,50000):'Resposta binária. Content-Type: '+item.contentType}catch(e){item.response='Resposta não legível: '+e.message}render()}return response},err=>{if(item){item.status='ERRO';item.response=String(err);render()}throw err})}}
if(W.XMLHttpRequest){const p=W.XMLHttpRequest.prototype,oo=p.open,os=p.send;p.open=function(m,u,...r){this.__lex={m,u};return oo.call(this,m,u,...r)};p.send=function(...a){const q=this.__lex||{},item=add(q.u,'XHR',q.m||'GET','Pendente');this.addEventListener('loadend',()=>{if(!item)return;item.status=this.status+' '+this.statusText;item.contentType=this.getResponseHeader('content-type')||'';try{item.response=this.responseType===''||this.responseType==='text'?(this.responseText||'').slice(0,50000):this.responseType==='json'?JSON.stringify(this.response).slice(0,50000):'Resposta binária ou não textual.'}catch{item.response='Resposta não legível.'}render()},{once:true});return os.apply(this,a)}}
if(W.WebSocket){const O=W.WebSocket;W.WebSocket=new Proxy(O,{construct(t,a){const ws=Reflect.construct(t,a),item=add(a[0],'WebSocket','WS','Conectando');ws.addEventListener('open',()=>{item.status='Conectado';render()});ws.addEventListener('message',e=>{item.response=('Mensagem recebida: '+(typeof e.data==='string'?e.data:'[dados binários]')).slice(0,50000);render()});ws.addEventListener('close',()=>{item.status='Conexão encerrada';render()});ws.addEventListener('error',()=>{item.status='Erro';render()});return ws}})}
if(W.EventSource){const O=W.EventSource;W.EventSource=new Proxy(O,{construct(t,a){const es=Reflect.construct(t,a),item=add(a[0],'EventSource','GET','Conectando');es.addEventListener('open',()=>{item.status='Conectado';render()});es.addEventListener('message',e=>{item.response=('Evento recebido: '+e.data).slice(0,50000);render()});es.addEventListener('error',()=>{item.status='Conexão interrompida';render()});return es}})}
if(navigator.sendBeacon){const old=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(u,data){add(u,'Beacon','POST','Enviado',data instanceof Blob?'Dados binários':String(data||'').slice(0,1000));return old(u,data)}}
function drag(el,handle,onlyHandle=false){
 let sx=0,sy=0,ox=0,oy=0,moved=false,down=false;
 handle.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(onlyHandle && e.target!==handle && !e.target.classList.contains('brand'))return;
  const r=el.getBoundingClientRect();sx=e.clientX;sy=e.clientY;ox=r.left;oy=r.top;moved=false;down=true;
  try{handle.setPointerCapture(e.pointerId)}catch{}
 });
 handle.addEventListener('pointermove',e=>{
  if(!down)return;
  const dx=e.clientX-sx,dy=e.clientY-sy;
  if(Math.abs(dx)+Math.abs(dy)>5)moved=true;
  if(moved){
   el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,ox+dx))+'px';
   el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,oy+dy))+'px';
   if(el===float)el.dataset.moved='1';
  }
 });
 const stop=()=>{down=false;if(el===float && moved){state.justDragged=true;setTimeout(()=>{state.justDragged=false;delete float.dataset.moved},250)}};
 handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);
}
float.addEventListener('click',e=>{
 if(state.justDragged || float.dataset.moved){e.preventDefault();e.stopPropagation();return}
 setPanel(!state.panel);
});
drag(float,float);
drag(panel,$('head'),true);
const observer=new MutationObserver(()=>scan());observer.observe(D.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href','action','data-src']});const timer=setInterval(scan,3000);
W.__LEXPRO={toggle:()=>setPanel(!state.panel),close:()=>{observer.disconnect();clearInterval(timer);root.remove();delete W.__LEXPRO}};
render();
})();