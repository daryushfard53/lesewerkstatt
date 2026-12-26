{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let books=[],shelf='',tab='pdfs',cur=null,toastT;
const cfg={look:'papier',font:'serif',size:18,mode:'scroll',lh:1.6,rand:'mittel',sort:'opened',pdf:'web',bar:'web',al:'links',...LS.get('cfg2',{})};
const WEB={mode:'scroll',font:'system',size:17,lh:1.5,rand:'schmal'};
if(!cfg.web)Object.assign(cfg,WEB,{look:'hell',web:1});
const toast=t=>{const e=$('#toast');($('#dlg').open?$('#dlg'):document.body).append(e);e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),3600)};

/* ---------- Speicher: IndexedDB auf dem Gerät ---------- */
let mem=null,dbp;
const open=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open('lesewerkstatt',1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta',{keyPath:'id'});r.result.createObjectStore('body',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction(['meta','body'],mode);const r=fn(t.objectStore('meta'),t.objectStore('body'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||new Error('Speichern abgebrochen'))})};
const store={
  all:async()=>{try{return await tx('readonly',m=>m.getAll())}catch{mem={};return[]}},
  body:async id=>mem?mem[id]:tx('readonly',(m,b)=>b.get(id)),
  put:async(m,b)=>{if(mem){if(b)mem[m.id]=b;return}await tx('readwrite',(M,B)=>{M.put(m);if(b)B.put(b)})},
  del:async id=>{if(mem){delete mem[id];return}await tx('readwrite',(M,B)=>{M.delete(id);B.delete(id)})}
};
const save=m=>store.put(m).catch(()=>toast('Speichern hat nicht geklappt. Ist der Speicher voll?'));

/* ---------- Dateiansicht ---------- */
const P={
  folder:'<path d="M3 7a2 2 0 012-2h4.5l2 2.5H19a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  doc:'<path d="M6 3h8l5 5v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2zM14 3v5h5M8 13h7M8 17h5"/>',
  cloud:'<path d="M7 18.5a4.5 4.5 0 01-.5-9 6 6 0 0111.5 1.5 3.8 3.8 0 01-.5 7.5z" fill="#3b9bff" stroke="#3b9bff"/>',
  air:'<path d="M8.5 18.5a8.5 8.5 0 117 0M9.5 15a5 5 0 115 0M12 12l4 8H8z"/>',
  app:'<path d="M6 3h8l5 5v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2zM12 10v6M9.5 13.5L12 16l2.5-2.5"/>',
  scan:'<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 9h8v6H8z"/>',
  pen:'<path d="M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3"/>',
  spark:'<path d="M12 3l2 6.5L20.5 12 14 14l-2 7-2-7-6.5-2L10 9.5z"/>',
  heart:'<path d="M12 20.5C5 15.5 3 12.5 3 9a4.7 4.7 0 019-2 4.7 4.7 0 019 2c0 3.5-2 6.5-9 11.5z"/>',
  cards:'<path d="M4 8h12v12H4zM8 8V4h12v12h-4"/>',bin:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  aa:'<path d="M3 18L8 6l5 12M5 14h6M15 18l3-7 3 7M16 16h4"/>',down:'<path d="M12 4v11M8 11l4 4 4-4M5 20h14"/>',upl:'<path d="M12 15V4M8 8l4-4 4 4M5 20h14"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 113.5 2.3c-.7.4-1 .8-1 1.7M12 16.8v.01"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const pct=b=>Math.round((b.prog||0)*100);
const due=b=>(b.cards||[]).filter(c=>(b.box?.[c.f]||0)<3).length;
const nameOf=b=>b.title+'.'+(b.ext||(b.kind==='md'?'txt':b.kind));
const sizeOf=b=>{const n=b.size||(b.len||[]).reduce((x,y)=>x+y,0);return n>=1e5?(n/1e6).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1e3))+' KB'};
const cv=b=>`<span class="cv">${b.cover?`<img alt="" src="${esc(b.cover)}">`:ic('doc')}</span>`;
const dots=(act,x,l)=>`<button class="ico dots" data-act="${act}" ${x} aria-label="Mehr zu ${esc(l)}"><svg viewBox="0 0 24 24"><path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/></svg></button>`;
const folders=()=>[...new Set([...LS.get('folders',[]),...books.map(b=>b.shelf).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,'de'));
const keep=l=>LS.set('folders',[...new Set(l)]);
const SORT={opened:['Zuletzt gelesen',(a,b)=>(b.opened||b.added)-(a.opened||a.added)],title:['Name',(a,b)=>a.title.localeCompare(b.title,'de',{numeric:true})],added:['Hinzugefügt',(a,b)=>b.added-a.added]};
const line=b=>`<div class="li"><button data-act="open" data-id="${b.id}">${cv(b)}<span><b>${esc(nameOf(b))}</b><small>${sizeOf(b)}${b.opened?` · ${pct(b)} %`:''}</small></span></button>${dots('more',`data-id="${b.id}"`,b.title)}</div>`;
const none=(i,t,x)=>`<div class="none">${ic(i)}<b>${t}</b>${x}</div>`;
function lib(){
  const G=$('#grid'),q=$('#q').value.trim().toLowerCase(),fs=folders();
  if(shelf&&!fs.includes(shelf))shelf='';
  document.querySelectorAll('#tabs button').forEach(b=>b.dataset.v===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('#lt').textContent=tab==='fav'?'Favoriten':tab==='set'?'Settings':shelf||'PDFs';
  $('#up').hidden=tab!=='pdfs'||!shelf;$('#add').hidden=tab!=='pdfs';$('.find').hidden=tab==='set';$('#sort').hidden=tab==='fav';
  if(tab==='set'){G.className='';G.innerHTML=settings();navigator.storage?.estimate?.().then(e=>{const n=$('#used');if(n&&e.usage)n.textContent=`Belegt auf diesem Gerät: ${(e.usage/1e6).toFixed(1).replace('.',',')} MB`}).catch(()=>{});return}
  const hit=b=>(nameOf(b)+' '+(b.author||'')).toLowerCase().includes(q),l=[...books].sort(SORT[cfg.sort][1]);
  if(tab==='fav'){const f=l.filter(b=>b.fav);G.className='';G.innerHTML=f.filter(hit).map(line).join('')||(f.length?none('doc','Nichts gefunden','Kein Favorit passt zu deiner Suche.'):none('heart','Noch keine Favoriten','Tippe bei einer Datei auf die drei Punkte und dann auf „Zu Favoriten“.'));return}
  const F=shelf?[]:fs.filter(f=>f.toLowerCase().includes(q)),B=l.filter(b=>(shelf?b.shelf===shelf:q||!b.shelf)&&hit(b));
  G.className='tiles';
  G.innerHTML=F.map(f=>{const n=books.filter(b=>b.shelf===f).length;return`<div class="item folder"><button data-act="folder" data-s="${esc(f)}"><span class="fi">${ic('folder')}</span><b>${esc(f)}</b><small>${n} ${n===1?'Objekt':'Objekte'}</small></button>${dots('fmore',`data-s="${esc(f)}"`,f)}</div>`}).join('')+
    B.map(b=>`<div class="item file"><button data-act="open" data-id="${b.id}">${cv(b)}<b>${esc(nameOf(b))}</b><small>${sizeOf(b)}</small></button>${dots('more',`data-id="${b.id}"`,b.title)}</div>`).join('')||
    (q?none('doc','Nichts gefunden','Keine Datei passt zu deiner Suche.'):none('folder',shelf?'Dieser Ordner ist leer':'Noch keine Dateien','Tippe oben auf das Plus, um etwas hinzuzufügen.'));
}
const settings=()=>`<div class="list">${row('type','Ansicht beim Lesen','Layout, Blättern, Schrift und Farbe','','','aa')}</div><div class="list">${framed?'':row('backup','Sicherung erstellen','Alles in eine Datei, z. B. für iCloud Drive','','','down')}${row('restore','Sicherung einspielen','Auch um Dateien auf iPad oder Mac zu bringen','','','upl')}</div><p class="hint">Alle Dateien bleiben auf diesem Gerät. Löschst du die App, sind auch sie weg. Sichere deshalb ab und zu. <span id="used"></span></p><div class="list">${row('help','So funktioniert die App','','','','help')}</div>`;

/* ---------- Dialoge ---------- */
const dlg=$('#dlg');
const sheet=(t,h)=>{$('#dt').textContent=t;$('#db').innerHTML=h;if(!dlg.open)dlg.showModal();dlg.querySelector('.sheet').scrollTop=0};
const shut=()=>{dlg.open&&dlg.close();document.body.append($('#toast'))};
let onBack=false;dlg.addEventListener('pointerdown',e=>{onBack=e.target===dlg});
dlg.addEventListener('click',e=>{if(e.target===dlg&&onBack)shut()});
const row=(act,b,s='',x='',c='',i='')=>`<button class="row ${c}" data-act="${act}" ${x}>${i?ic(i):''}<span><b>${esc(b)}</b>${s?`<small>${esc(s)}</small>`:''}</span></button>`;
const box=(...r)=>`<div class="list">${r.join('')}</div>`;
const by=id=>books.find(b=>b.id===id);

/* ---------- Import ---------- */
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Ein Teil der App fehlt. Bitte einmal mit Internet öffnen.'));document.head.append(s)});
DOMPurify.addHook('afterSanitizeAttributes',n=>{
  if(n.tagName==='IMG'&&!/^data:image\//.test(n.getAttribute('src')||''))n.remove();
  if(n.tagName==='A'){const h=n.getAttribute('href')||'';if(/^https?:/.test(h)){n.target='_blank';n.rel='noopener noreferrer'}else n.removeAttribute('href')}
});
const clean=h=>DOMPurify.sanitize(h,{USE_PROFILES:{html:true},FORBID_TAGS:['style','form','input','button','textarea','select','video','audio','source','picture'],FORBID_ATTR:['style','class','srcset','width','height','background'],ADD_ATTR:['data-ch','data-to']});
const dom=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};
const textOf=h=>dom(h).textContent;
function split(html){
  const root=dom(clean(html)),h1=root.querySelectorAll('h1').length,tag=h1>1?'H1':'H2',ch=[];
  let box=document.createElement('div'),title='';
  const push=()=>{if(box.textContent.trim()||box.querySelector('img'))ch.push({title,html:box.innerHTML});box=document.createElement('div')};
  for(const n of [...root.childNodes]){
    const only=box.children.length===1&&box.firstElementChild.tagName==='H1'&&!box.querySelector('img');
    if(n.tagName===tag){if(!only)push();title=n.textContent.trim()}
    box.append(n)
  }
  push();ch.forEach((c,i)=>c.title||=i?'Abschnitt '+(i+1):'Anfang');
  return{chapters:ch,title:root.querySelector('h1')?.textContent.trim()||dom(ch[0]?.html||'').querySelector('h1')?.textContent.trim()}
}
const fromMd=s=>split(marked.parse(s,{breaks:true,gfm:true}));
function cardsOf(chs){
  const out=[];let f=null;
  for(const c of chs){const r=dom(c.html);r.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));
    for(const p of r.querySelectorAll('p,li')){if(p.querySelector('p'))continue;for(const l of p.textContent.split('\n').map(x=>x.trim())){let m;
      if(m=l.match(/^(?:Frage|F|Q)(?:\s*\d+)?\s*:\s*(.+)/i))f=m[1];
      else if(f&&(m=l.match(/^(?:Antwort|A)(?:\s*\d+)?\s*:\s*(.+)/i))){out.push({f,a:m[1]});f=null}
      else if(l&&!f&&out.length&&p.textContent.includes(out.at(-1).a)&&/^\s*(Frage|F|Q)/i.test(p.textContent))out.at(-1).a+=' '+l}}}
  return out;
}
async function add(meta,body,old){
  if(body.chapters){if(!body.chapters.length)throw new Error('Darin steht kein lesbarer Text.');meta.len=body.chapters.map(c=>textOf(c.html).length||1);meta.cards=cardsOf(body.chapters)}
  const m={id:uid(),added:Date.now(),prog:0,marks:[],bms:[],...old,...meta};
  await store.put(m,{...body,id:m.id});
  if(old)books=books.filter(b=>b.id!==m.id);books.push(m);return m;
}
const thumb=async(src,max=480)=>{const i=new Image();i.src=src;await i.decode();const k=Math.min(1,max/i.width),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)};
async function epub(buf){
  if(!window.JSZip)await load('vendor/jszip.min.js');
  let z;try{z=await JSZip.loadAsync(buf)}catch{throw new Error('Diese EPUB-Datei ist beschädigt.')}
  const enc=await z.file('META-INF/encryption.xml')?.async('string');
  if(z.file('META-INF/rights.xml')||(enc&&[...enc.matchAll(/EncryptionMethod[^>]*Algorithm="([^"]+)"/g)].some(m=>!/embedding|RC$/.test(m[1]))))throw new Error('Dieses Buch ist kopiergeschützt und lässt sich hier nicht öffnen.');
  const X=(s,t='application/xml')=>new DOMParser().parseFromString(s,t),all=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
  const cont=await z.file('META-INF/container.xml')?.async('string');if(!cont)throw new Error('Das ist keine gültige EPUB-Datei.');
  const opf=all(X(cont),'rootfile')[0].getAttribute('full-path');
  const norm=(base,h)=>{const o=[];for(const s of (base.replace(/[^/]*$/,'')+h).split('/'))s==='..'?o.pop():s&&s!=='.'&&o.push(s);const r=o.join('/');try{return decodeURIComponent(r)}catch{return r}};
  const d=X(await z.file(opf).async('string')),man={};
  all(d,'item').forEach(i=>man[i.id||i.getAttribute('id')]={path:norm(opf,i.getAttribute('href')),type:i.getAttribute('media-type')||'',prop:i.getAttribute('properties')||''});
  const types=Object.fromEntries(Object.values(man).map(i=>[i.path,i.type])),cache={};
  const img=p=>cache[p]??=(async()=>z.file(p)&&/^image\//.test(types[p]||'')?`data:${types[p]};base64,`+await z.file(p).async('base64'):'')();
  const spine=all(d,'itemref').map(r=>man[r.getAttribute('idref')]).filter(i=>i&&z.file(i.path)),idx=Object.fromEntries(spine.map((s,i)=>[s.path,i]));
  const names={},nav=Object.values(man).find(i=>/\bnav\b/.test(i.prop)),ncx=Object.values(man).find(i=>/ncx/.test(i.type));
  if(nav&&z.file(nav.path))X(await z.file(nav.path).async('string'),'text/html').querySelectorAll('nav a').forEach(a=>names[norm(nav.path,(a.getAttribute('href')||'').split('#')[0])]??=a.textContent.trim());
  else if(ncx&&z.file(ncx.path))all(X(await z.file(ncx.path).async('string')),'navPoint').forEach(n=>names[norm(ncx.path,all(n,'content')[0]?.getAttribute('src').split('#')[0]||'')]??=all(n,'text')[0]?.textContent.trim());
  const chapters=[];
  for(const s of spine){
    const h=X((await z.file(s.path).async('string')).replace(/<(title|script|style)([^>]*)\/>/g,'<$1$2></$1>'),'text/html');
    for(const i of h.querySelectorAll('svg image')){const n=h.createElement('img');n.setAttribute('src',i.getAttribute('xlink:href')||i.getAttribute('href')||'');i.closest('svg').replaceWith(n)}
    for(const i of h.querySelectorAll('img'))i.setAttribute('src',await img(norm(s.path,i.getAttribute('src')||'')));
    for(const a of h.querySelectorAll('a[href]')){const[p,t]=a.getAttribute('href').split('#'),k=/^\w+:/.test(p)?undefined:p?idx[norm(s.path,p)]:idx[s.path];if(k!==undefined){a.dataset.ch=k;a.dataset.to=t||''}}
    const html=clean(h.body.innerHTML);
    chapters.push({title:names[s.path]||h.querySelector('h1,h2,h3')?.textContent.trim()||'Abschnitt '+(chapters.length+1),html});
  }
  const cid=all(d,'meta').find(m=>m.getAttribute('name')==='cover')?.getAttribute('content'),ci=Object.values(man).find(i=>/cover-image/.test(i.prop))||man[cid];
  let cov;try{const s=ci&&await img(ci.path);if(s)cov=await thumb(s)}catch{}
  return{meta:{title:all(d,'title')[0]?.textContent.trim(),author:all(d,'creator')[0]?.textContent.trim(),cover:cov,kind:'epub'},body:{chapters}};
}
let pdfjs;
const pdfOpen=async buf=>{if(!pdfjs){pdfjs=await import('./vendor/pdf.js');pdfjs.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.js',document.baseURI).href}
  try{return await pdfjs.getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false}).promise}catch(e){throw new Error(e.name==='PasswordException'?'Diese PDF ist mit einem Passwort geschützt.':'Diese PDF lässt sich nicht öffnen.')}};
const draw=async(doc,n,w)=>{const p=await doc.getPage(n),v=p.getViewport({scale:w/p.getViewport({scale:1}).width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c};
async function importFile(f){
  const base=f.name.replace(/\.[^.]+$/,''),ext=f.name.split('.').pop().toLowerCase(),sh=shelf||'';
  let r;
  if(ext==='epub')r=await epub(await f.arrayBuffer());
  else if(ext==='pdf'){const buf=await f.arrayBuffer(),d=await pdfOpen(buf);r={meta:{kind:'pdf',pages:d.numPages,cover:(await draw(d,1,400)).toDataURL('image/jpeg',.82)},body:{pdf:buf}};d.destroy()}
  else if(ext==='docx'){if(!window.mammoth)await load('vendor/mammoth.browser.min.js');const s=split((await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()})).value);r={meta:{title:s.title,kind:'docx'},body:{chapters:s.chapters}}}
  else if(/^(html?)$/.test(ext)){const h=new DOMParser().parseFromString(await f.text(),'text/html');const s=split(h.body.innerHTML);r={meta:{title:s.title||h.title,kind:'html'},body:{chapters:s.chapters}}}
  else if(/^(md|markdown|txt)$/.test(ext)){let t=await f.text();if(ext==='txt')t=t.replace(/^[ \t]+(?![-*\d])/gm,'');const s=fromMd(t);r={meta:{title:s.title,kind:'md'},body:{chapters:s.chapters,src:t}}}
  else throw new Error('Dieses Format kennt die App nicht. Es gehen EPUB, PDF, Word, Markdown, Text und HTML.');
  r.meta.title||=base;return add({shelf:sh,size:f.size,ext,...r.meta},r.body);
}
/* Fotos zu einer PDF zusammensetzen */
const photo=async f=>{const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,2000/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85));return{b,w:c.width,h:c.height,u:URL.createObjectURL(b)}}finally{URL.revokeObjectURL(u)}};
async function pdfOf(ps){
  const out=[],off=[];let n=0;const put=x=>{out.push(x);n+=x.size??x.length},obj=(i,...x)=>{off[i]=n;put(i+' 0 obj\n');x.forEach(put);put('\nendobj\n')};
  put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${ps.length}/Kids[${ps.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
  ps.forEach((p,i)=>{const o=3+i*3,W=595,H=Math.round(W*p.h/p.w),s=`q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    obj(o,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${o+1} 0 R/Resources<</XObject<</I ${o+2} 0 R>>>>>>`);obj(o+1,`<</Length ${s.length}>>stream\n${s}\nendstream`);
    obj(o+2,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.b.size}>>stream\n`,p.b,'\nendstream')});
  const x=n;put(`xref\n0 ${off.length}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out,{type:'application/pdf'});
}
let scans=[];
$('#cam').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{scans.push(await photo(f))}catch{return toast('Das Foto ließ sich nicht lesen.')}
  const nm=$('#sn')?.value||'Scan '+new Date().toLocaleDateString('de-DE');
  sheet(scans.length===1?'1 Seite gescannt':scans.length+' Seiten gescannt',`<div class="shots">${scans.map((s,i)=>`<img alt="Seite ${i+1}" src="${s.u}">`).join('')}</div><label>Name<input id="sn" value="${esc(nm)}"></label><button class="btn two" data-act="shot">Weitere Seite</button><button class="btn" data-act="scanSave">Als PDF speichern</button>`)};
$('#file').onchange=async e=>{
  const fs=[...e.target.files];e.target.value='';shut();let ok=0,err='';
  for(const f of fs){toast(`${f.name} wird hinzugefügt`);try{await importFile(f);ok++}catch(x){err=`${f.name}: ${x.message}`}}
  lib();toast(err||(ok===1?'Hinzugefügt':ok+' Dateien hinzugefügt'));navigator.storage?.persist?.().catch(()=>{});
};
function editor(b,src=''){
  const d=b?null:LS.get('draft',null);
  sheet(b?'Text bearbeiten':'Text einsetzen',`<label>Titel<input id="et" value="${esc(b?b.title:d?.t||'')}" placeholder="Kommt sonst aus der ersten Überschrift"></label><label>Ordner<input id="es" value="${esc(b?b.shelf:d?.s??shelf)}" placeholder="z. B. KFZ, Verhandeln, Prüfung"></label><label>Text<textarea id="ex" placeholder="Hier einfügen. Zeilen mit # oder ## werden zu Überschriften.">${esc(b?src:d?.x||'')}</textarea></label><button class="btn" data-act="saveText" data-id="${b?.id||''}">Speichern</button>`);
  if(!b)$('#db').oninput=()=>$('#ex')&&LS.set('draft',{t:$('#et').value,s:$('#es').value,x:$('#ex').value});else $('#db').oninput=null;
}

/* ---------- Lesen ---------- */
const view=$('#view'),text=$('#text'),R=$('#reader');
let ch=0,page=0,pages=1,W=1,body=null,pd=null,zoom=1,io=null,marking=null;
const FONT={serif:'Literata,Georgia,serif',sans:'Hanken,system-ui,sans-serif',system:'-apple-system,system-ui,sans-serif'};
function look(){R.dataset.look=cfg.look;R.style.setProperty('--ff',FONT[cfg.font]);R.style.setProperty('--fs',cfg.size+'px');R.style.setProperty('--lh',cfg.lh);R.classList.toggle('scroll',cfg.mode==='scroll');R.dataset.font=cfg.font;R.dataset.bar=cfg.bar;R.dataset.al=cfg.al;LS.set('cfg2',cfg)}
async function openBook(id){
  const b=by(id);let bd;try{bd=await store.body(id)}catch{}
  if(!bd)return toast('Der Inhalt dieses Titels wurde nicht gefunden.');
  cur=b;body=bd;b.opened=Date.now();shut();look();$('#rtitle').textContent=nameOf(b);$('#an').textContent=nameOf(b);R.hidden=false;R.className=isScroll()?'scroll':'';R.style.transform='';inertLib(true);
  if(!await render())return;
  save(b);if(cfg.bar==='kurz')R.classList.add('peek');clearTimeout(peekT);peekT=setTimeout(()=>R.classList.remove('peek'),2600);
}
/* Zeigt Text, eine PDF als Webseite oder die PDF im Original */
async function render(){
  const b=cur,p=b.pos||{},isPdf=!!body.pdf;let web=null;
  io?.disconnect();pd?.destroy();pd=null;full=null;text.innerHTML='';$('#pdf').innerHTML='';
  if(isPdf&&cfg.pdf==='web')try{web=await webOf(b,body)}catch(e){console.error(e)}
  if(cur!==b)return false;
  if(isPdf&&web)body.chapters=web;
  const orig=isPdf&&!web;$('#view').hidden=orig;$('#pdf').hidden=!orig;R.classList.toggle('flow',isPdf&&!orig);
  if(orig){
    if(cfg.pdf==='web')toast('Diese PDF enthält keinen lesbaren Text. Du siehst das Original.');
    try{const d=await pdfOpen(body.pdf);if(cur!==b){d.destroy();return false}pd=d;await pdfLay(Math.min(d.numPages,p.p||(p.ch??0)+1))}catch(e){closeBook();toast(e.message);return false}
  }else{await document.fonts?.ready;if(cur!==b)return false;show(Math.min(p.ch??Math.max(0,(p.p||1)-1),body.chapters.length-1),p.frac||0)}
  return true;
}
/* PDF-Seiten in fließenden Text umwandeln. Jede Seite wird ein Abschnitt. */
async function webOf(b,bd){
  if(b.noText)return null;if(bd.web)return bd.web;
  toast('PDF wird als Webseite aufbereitet');
  const doc=await pdfOpen(bd.pdf),pages=[],sizes={};
  try{
    for(let n=1;n<=doc.numPages;n++){
      const pg=await doc.getPage(n),v=pg.getViewport({scale:1}),its=(await pg.getTextContent()).items,L=[];let l=null;
      for(const t of its){if(t.str===undefined)continue;const h=Math.hypot(t.transform[2],t.transform[3])||t.height,x=t.transform[4],y=t.transform[5];
        if(t.str.trim()){
          if(!l||Math.abs(l.y-y)>Math.max(h,l.h)*.5||x<l.x2-h*2){l={s:'',x,y,h,x2:x};L.push(l)}
          if(l.s&&x-l.x2>h*.15&&!/\s$/.test(l.s))l.s+=' ';
          l.s+=t.str;l.x2=x+t.width;l.h=Math.max(l.h,h);sizes[Math.round(h*2)/2]=(sizes[Math.round(h*2)/2]||0)+t.str.length
        }else if(l&&t.str&&!/\s$/.test(l.s))l.s+=' ';
      }
      const ops=await pg.getOperatorList(),O=pdfjs.OPS,pic=ops.fnArray.some(f=>f===O.paintImageXObject||f===O.paintInlineImageXObject);
      pages.push({L:L.map(q=>({...q,s:q.s.trim()})),H:v.height,W:v.width,pic});pg.cleanup();
    }
    if(pages.reduce((a,p)=>a+p.L.reduce((x,l)=>x+l.s.length,0),0)<20*pages.length){b.noText=true;return null}
    const base=+Object.entries(sizes).sort((a,c)=>c[1]-a[1])[0][0],key=l=>l.s.replace(/\d+/g,'#'),rim=(l,p)=>l.y<p.H*.08||l.y>p.H*.92,seen={};
    pages.forEach(p=>new Set(p.L.filter(l=>rim(l,p)).map(key)).forEach(k=>seen[k]=(seen[k]||0)+1));
    const out=[];let prev=null;
    for(const[i,p]of pages.entries()){
      const ls=p.L.filter(l=>!(rim(l,p)&&(/^[-–\s]*(Seite\s*)?\d+(\s*(\/|von)\s*\d+)?[-–\s]*$/i.test(l.s)||seen[key(l)]>=3))),B=[];
      const gaps=ls.slice(1).map((l,k)=>ls[k].y-l.y).filter(g=>g>0&&g<base*3).sort((a,c)=>a-c),gap=gaps[gaps.length>>1]||base*1.4,right=Math.max(0,...ls.map(l=>l.x2));
      let q=null,last=null;
      for(const l of ls){
        const lv=l.h>base*1.6?1:l.h>base*1.28?2:l.h>base*1.12?3:0,bul=/^[•▪◦●‣·\uf0b7\uf0a7]\s*|^[–-]\s+/.test(l.s)&&!lv,g=last?last.y-l.y:0;
        const brk=!q||bul||lv!==q.lv||(last&&(g>Math.max(gap*1.35,lv?l.h*1.7:0)||(g<-base&&/[.!?:]$/.test(last.s))||(!lv&&last.x2<right-(right*.18)&&/[.!?:“"]$/.test(last.s))))||/^(Frage|Antwort)(\s*\d+)?\s*:/i.test(l.s)||/^\d+[.)]\s/.test(l.s);
        if(brk){q={lv,bul,s:bul?l.s.replace(/^[•▪◦●‣·\uf0b7\uf0a7–-]\s*/,''):l.s};B.push(q)}
        else q.s=/[a-zäöüß]-$/.test(q.s)&&/^[a-zäöüß]/.test(l.s)&&!/^(und|oder|bzw)\b/.test(l.s)?q.s.slice(0,-1)+l.s:q.s+' '+l.s;
        last=l;
      }
      // Absatz, der über den Seitenwechsel läuft, zusammenfügen
      if(prev&&B[0]&&!B[0].lv&&!B[0].bul&&!prev.lv&&!/[.!?:“"]$/.test(prev.s)&&/^[a-zäöüß]/.test(B[0].s)){prev.s=/[a-zäöüß]-$/.test(prev.s)?prev.s.slice(0,-1)+B[0].s:prev.s+' '+B[0].s;B.shift()}
      let img='';if(ls.reduce((a,l)=>a+l.s.length,0)<40&&(p.pic||!ls.length)&&p.pic){img=(await draw(doc,i+1,900)).toDataURL('image/jpeg',.72);B.length=0}
      if(B.length)prev=B.at(-1);out.push({B,img,pic:p.pic&&!img});
    }
    const chs=out.map((o,i)=>{let h='',ul=false;for(const q of o.B){if(q.bul!==ul){h+=q.bul?'<ul>':'</ul>';ul=q.bul}h+=q.bul?`<li>${esc(q.s)}</li>`:q.lv?`<h${q.lv}>${esc(q.s)}</h${q.lv}>`:`<p>${esc(q.s)}</p>`}
      if(ul)h+='</ul>';if(o.img)h+=`<p><img alt="Seite ${i+1}" src="${o.img}"></p>`;if(o.pic)h+=`<p class="orig"><a data-orig="${i+1}">Abbildung im Original ansehen (Seite ${i+1})</a></p>`;return{title:'Seite '+(i+1),html:clean(h)||'<span></span>'}});
    chs.forEach(c=>c.html=c.html.replace('<p><a data-orig','<p class="orig"><a data-orig'));
    b.len=chs.map(c=>textOf(c.html).length||1);b.cards=cardsOf(chs);bd.web=chs;
    const{chapters,...st}=bd;await store.put(b,st).catch(()=>{});$('#toast').classList.remove('on');return chs;
  }finally{doc.destroy()}
}
let peekT;const inertLib=v=>{$('#lib').inert=$('#tabs').inert=v};
const tools=()=>{clearTimeout(peekT);R.classList.remove('peek');if(cfg.bar==='web'&&!R.classList.contains('tools-on'))R.classList.toggle('mini');else R.classList.toggle('tools-on')};
let ly=0;const mini=(y,max)=>{if(Math.abs(y-ly)<6)return;R.classList.toggle('mini',y>ly&&y>40&&y<max-4);ly=y};
function closeBook(){R.hidden=true;inertLib(false);$('#sel').hidden=true;io?.disconnect();pd?.destroy();pd=null;if(cur)save(cur);cur=null;body=null;full=null;text.innerHTML='';$('#pdf').innerHTML='';lib()}
const RAND={schmal:[18,860],mittel:[24,660],breit:[44,520]};
const isScroll=()=>cfg.mode==='scroll',root=(c=ch)=>isScroll()?text.children[c]:text;
let full=null,still=0;
const paint=c=>{for(const m of cur.marks.filter(m=>m.ch===c))wrap(m.s,m.e,m.id,'',c)};
function show(c,frac=0,end=false){
  ch=c;
  if(isScroll()){
    if(full!==cur.id){text.innerHTML=body.chapters.map(x=>`<section>${x.html}</section>`).join('');full=cur.id;body.chapters.forEach((_,i)=>paint(i));
      text.querySelectorAll('img').forEach(i=>i.complete||(i.onload=()=>{if(cur&&isScroll()&&Date.now()<still)goto(cur.pos)}))}
    layout();still=Date.now()+2500;cur.pos={ch:c,frac};goto(cur.pos);scrolled();return;
  }
  full=null;text.innerHTML=body.chapters[c].html;paint(c);
  layout();page=end?pages-1:Math.min(pages-1,Math.floor(frac*pages+.001));place();
  text.querySelectorAll('img').forEach(i=>i.complete||(i.onload=()=>{if(ch!==c||!cur||isScroll())return;const f=page/pages;layout();page=end?pages-1:Math.min(pages-1,Math.floor(f*pages+.001));place()}));
}
const goto=p=>{const e=text.children[p.ch];view.scrollTop=p.ch||p.frac?e.offsetTop+p.frac*e.offsetHeight-(p.frac?0:20):0};
function layout(){
  W=view.clientWidth;const[m,max]=RAND[cfg.rand],pad=Math.max(m,(W-max)/2),v=isScroll();R.style.setProperty('--vh',view.clientHeight+'px');
  Object.assign(text.style,{marginLeft:pad+'px',width:W-2*pad+'px',columnWidth:v?'':W-2*pad+'px',columnGap:v?'':2*pad+'px'});
  if(v){text.style.transform='';text.classList.remove('slide')}else{view.scrollTop=0;pages=Math.max(1,Math.round((text.scrollWidth+2*pad)/W))}
}
function scrolled(){
  if(!cur||pd||!isScroll()||full!==cur.id||view.clientWidth!==W)return;
  const y=view.scrollTop;let c=0;mini(y,view.scrollHeight-view.clientHeight);while(c<text.children.length-1&&text.children[c+1].offsetTop<=y+22)c++;
  const e=text.children[c];ch=c;cur.pos={ch:c,frac:Math.max(0,(y-e.offsetTop)/e.offsetHeight)};
  cur.prog=y+view.clientHeight>=view.scrollHeight-4?1:Math.min(1,(y+view.clientHeight)/view.scrollHeight);status(`${body.chapters[c].title} · ${Math.round(cur.prog*100)} %`);later();
}
function place(slide){
  text.classList.toggle('slide',!!slide);text.style.transform=`translateX(${-page*W}px)`;
  const L=cur.len,t=L.reduce((a,b)=>a+b,0),done=L.slice(0,ch).reduce((a,b)=>a+b,0)+L[ch]*(page+1)/pages;
  cur.prog=done/t;cur.pos={ch,frac:page/pages};status(`${body.chapters[ch].title} · ${pages-page-1?`noch ${pages-page-1} ${pages-page-1===1?'Seite':'Seiten'}`:'letzte Seite'}`);later();
}
const status=t=>{$('#rpos').textContent=t;$('#rt i').style.width=cur.prog*100+'%';$('#bm').classList.toggle('on',!!bmHere())};
let lt;const later=()=>{clearTimeout(lt);const b=cur;lt=setTimeout(()=>save(b),400)};
const bmHere=()=>cur.bms.find(m=>pd?m.p===cur.pos.p:(m.ch??m.p-1)===ch&&(isScroll()?Math.abs((m.frac||0)-cur.pos.frac)*root().offsetHeight<view.clientHeight/2:Math.floor(m.frac*pages+.001)===page));
const calmMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function turn(d){
  if(pd)return pdfGo(cur.pos.p+d,true);
  if(isScroll())return view.scrollBy({top:d*view.clientHeight*.88,behavior:calmMotion()?'auto':'smooth'});
  const n=page+d;
  if(n>=0&&n<pages){page=n;place(true)}else if(n<0&&ch)show(ch-1,0,true);else if(n>=pages&&ch<body.chapters.length-1)show(ch+1);else{place(true);if(d>0)toast(cur.cards?.length?'Ende erreicht. Mit den Karten kannst du dich jetzt abfragen.':'Du hast das Ende erreicht.')}
}
/* Zeichenpositionen für Markierungen und Suche */
const nodes=c=>{const w=document.createTreeWalker(root(c),NodeFilter.SHOW_TEXT),o=[];let n,p=0;while(n=w.nextNode()){o.push([n,p]);p+=n.length}return o};
const unwrap=q=>text.querySelectorAll(q).forEach(m=>{m.replaceWith(...m.childNodes)});
function wrap(s,e,id,cls,c=ch){for(const[n,p]of nodes(c)){const a=Math.max(s-p,0),b=Math.min(e-p,n.length);if(a>=b||!n.data.slice(a,b).trim())continue;const r=document.createRange();r.setStart(n,a);r.setEnd(n,b);const m=document.createElement('mark');if(id)m.dataset.m=id;if(cls)m.className=cls;r.surroundContents(m)}}
const reveal=el=>{if(!el)return;if(isScroll()){view.scrollTop+=el.getBoundingClientRect().top-view.getBoundingClientRect().top-view.clientHeight*.25;scrolled();return}const x=el.getClientRects()[0]||el.getBoundingClientRect(),t=text.getBoundingClientRect();page=Math.max(0,Math.min(pages-1,Math.floor((x.left-t.left+2)/W)));place()};
function jump(c,s,e){unwrap('.hit');show(c);wrap(s,e,'','hit',c);if(isScroll())return reveal(root(c).querySelector('.hit'));unwrap('.hit');wrap(s,e,'','hit');layout();reveal(text.querySelector('.hit'))}
view.addEventListener('scroll',()=>{if(view.scrollLeft)view.scrollLeft=0;if(isScroll())scrolled();else view.scrollTop=0},{passive:true});
for(const t of['wheel','touchmove'])view.addEventListener(t,()=>{still=0},{passive:true});
const picked=()=>{const s=getSelection();return s&&!s.isCollapsed&&s.rangeCount&&text.contains(s.getRangeAt(0).commonAncestorContainer)?s.getRangeAt(0):null};
document.addEventListener('selectionchange',()=>{const r=cur&&!pd&&picked();marking=null;if(r){const c=isScroll()?[...text.children].findIndex(x=>x.contains(r.startContainer)):ch;if(c>=0){const el=root(c),q=document.createRange();q.selectNodeContents(el);const all=q.toString().length;q.setEnd(r.startContainer,r.startOffset);const s=q.toString().length,t=r.toString().slice(0,all-s);marking={ch:c,s,e:s+t.length,text:t.trim()}}}$('#sel').hidden=!r||!marking?.text});
let g=null;
view.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)g={x:e.clientX,y:e.clientY,t:Date.now(),had:!!picked(),touch:e.pointerType!=='mouse'}});
view.addEventListener('pointermove',e=>{if(!g||!g.touch||isScroll()||picked())return;const d=e.clientX-g.x;if(g.drag||Math.abs(d)>10){g.drag=true;text.classList.remove('slide');text.style.transform=`translateX(${-page*W+d}px)`}});
const up=e=>{if(!g)return;const q=g,d=e.clientX-q.x;g=null;
  if(q.drag){if(!picked()&&Math.abs(d)>45&&e.type==='pointerup')turn(d<0?1:-1);else place(true);return}
  if(e.type!=='pointerup'||q.had||picked()||Date.now()-q.t>450||Math.hypot(d,e.clientY-q.y)>10)return;
  const a=e.target.closest('a'),m=e.target.closest('mark[data-m]');
  if(a?.dataset.ch){show(+a.dataset.ch);const t=a.dataset.to&&root().querySelector('#'+CSS.escape(a.dataset.to));t&&reveal(t);return}
  if(a?.dataset.orig){cur.pos={p:+a.dataset.orig};cfg.pdf='orig';look();toast('Original. Zurück zur Webseite geht über „Ansicht“.');return void render()}
  if(a?.href)return;
  if(m){const id=m.dataset.m;return void setTimeout(()=>sheet('Markierung',`<p>${esc(cur.marks.find(x=>x.id===id)?.text)}</p><button class="btn two" data-act="unmark" data-m="${esc(id)}">Markierung entfernen</button>`),80)}
  const f=isScroll()?.5:e.clientX/innerWidth;f<.28?turn(-1):f>.72?turn(1):tools()};
/* Vom linken Rand nach rechts wischen: zurück zu den Dateien */
let edge=null;const atEdge=(x,t)=>x<28&&!t.closest('button');
R.addEventListener('touchstart',e=>{if(e.touches.length===1&&atEdge(e.touches[0].clientX,e.target))e.preventDefault()},{passive:false});
R.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&e.isPrimary&&atEdge(e.clientX,e.target)){edge={x:e.clientX,y:e.clientY};e.stopPropagation();try{R.setPointerCapture(e.pointerId)}catch{}}},true);
R.addEventListener('pointermove',e=>{if(!edge)return;R.classList.remove('back');R.style.transform=`translateX(${Math.max(0,e.clientX-edge.x)}px)`});
for(const t of['pointerup','pointercancel'])R.addEventListener(t,e=>{if(!edge)return;const d=e.clientX-edge.x,y=Math.abs(e.clientY-edge.y);edge=null;R.classList.add('back');
  if(t==='pointerup'&&d>80){R.style.transform='translateX(100%)';setTimeout(()=>{closeBook();R.style.transform=''},200);return}
  R.style.transform='';if(t==='pointerup'&&Math.abs(d)<10&&y<10)isScroll()?tools():turn(-1)},true);
view.addEventListener('pointerup',up);view.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(!cur||dlg.open)return;if(e.key==='ArrowRight'||e.key===' ')turn(1);else if(e.key==='ArrowLeft')turn(-1);else if(isScroll()&&!pd&&/^Arrow(Up|Down)$/.test(e.key))view.scrollBy(0,e.key==='ArrowDown'?80:-80);else if(e.key==='Escape')closeBook();else return;e.preventDefault()});
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!cur)return;if(pd)pdfLay(cur.pos?.p||1);else relay()},150)});
const relay=()=>{if(pd)return pdfLay(cur.pos.p);if(isScroll()||full)return show(cur.pos.ch,cur.pos.frac);const f=page/pages;layout();page=Math.min(pages-1,Math.floor(f*pages+.001));place()};
const side=()=>!isScroll();
function pdfGo(p,smooth){const b=$('#pdf'),e=b.children[p-1];if(!e)return;const behavior=smooth&&!calmMotion()?'smooth':'auto';side()?b.scrollTo({left:e.offsetLeft-Math.max(0,(b.clientWidth-e.offsetWidth)/2),top:0,behavior}):b.scrollTo({top:e.offsetTop-b.offsetTop,behavior})}
async function pdfLay(p){
  io?.disconnect();const box=$('#pdf'),doc=pd,v=(await doc.getPage(1)).getViewport({scale:1}),S=side();if(pd!==doc)return;
  const w=(S?Math.min(box.clientWidth,box.clientHeight*v.width/v.height):Math.min(box.clientWidth,900))*zoom,h=w*v.height/v.width,mx=Math.max(0,(box.clientWidth-w)/2);
  box.className=S?'side'+(zoom>1?' free':''):'';
  box.innerHTML=[...Array(doc.numPages)].map((_,i)=>`<div data-p="${i+1}" style="width:${w}px;height:${h}px;${S?`margin:auto ${mx}px`:''}"></div>`).join('');
  io=new IntersectionObserver(es=>es.forEach(async e=>{const d=e.target;if(!e.isIntersecting){d.innerHTML='';d.dataset.on='';return}if(d.dataset.on)return;d.dataset.on=1;
    try{const c=await draw(doc,+d.dataset.p,Math.min(w*Math.min(devicePixelRatio,2),2400));if(d.dataset.on&&d.isConnected){d.style.height=w*c.height/c.width+'px';d.replaceChildren(c)}}catch{d.dataset.on=''}}),{root:box,rootMargin:S?'0px 100%':'100% 0px'});
  [...box.children].forEach(d=>io.observe(d));pdfGo(p);pdfPos();
}
function pdfPos(){if(!pd||!cur)return;const b=$('#pdf'),S=side();if(!S)mini(b.scrollTop,b.scrollHeight-b.clientHeight);const y=S?b.scrollLeft+b.clientWidth/2:b.scrollTop+b.clientHeight/3+b.offsetTop;let p=1;for(const d of b.children){if((S?d.offsetLeft:d.offsetTop)<=y)p=+d.dataset.p;else break}if(!S&&b.scrollHeight>b.clientHeight&&b.scrollTop+b.clientHeight>=b.scrollHeight-4)p=pd.numPages;cur.pos={p};cur.prog=p/pd.numPages;status(`Seite ${p} von ${pd.numPages}`);later()}
$('#pdf').addEventListener('scroll',pdfPos,{passive:true});
$('#pdf').addEventListener('click',e=>{const f=side()&&zoom===1?e.clientX/innerWidth:.5;f<.28?turn(-1):f>.72?turn(1):tools()});

/* ---------- Inhalt, Suche, Schrift ---------- */
function toc(){
  sheet('Inhalt',(pd?'':`<input id="find" type="search" placeholder="Im Text suchen" aria-label="Im Text suchen"><div id="hits"></div>`)+
    (cur.cards?.length?box(row('learn',`Karten lernen`,`${due(cur)} von ${cur.cards.length} noch nicht sicher`,`data-id="${cur.id}"`,'','cards')):'')+
    (cur.bms.length?'<p class="sub">Lesezeichen</p>'+box(...cur.bms.map(m=>row('goBm',m.t,'',`data-m="${m.id}"`))):'')+'<p class="sub">Kapitel</p>'.replace('Kapitel',pd?'Seiten':'Kapitel')+box(
    pd?[...Array(pd.numPages)].map((_,i)=>row('goP','Seite '+(i+1),'',`data-p="${i+1}"`,cur.pos.p===i+1?'on':'')).join(''):body.chapters.map((c,i)=>row('goCh',c.title,'',`data-c="${i}"`,i===ch?'on':'')).join(''))+
    (cur.marks.length?`<p class="sub">Deine Markierungen</p>`+box(...cur.marks.map(m=>row('goMark',m.text,body.chapters[m.ch]?.title,`data-m="${m.id}"`))):''));
  $('#db').oninput=e=>{if(e.target.id!=='find')return;const q=e.target.value.trim().toLowerCase(),o=[];
    if(q.length>1)body.chapters.some((c,i)=>{const t=textOf(c.html),l=t.toLowerCase();let p=-1;while((p=l.indexOf(q,p+1))>=0&&o.length<40)o.push(row('goHit',(p>30?'… ':'')+t.slice(Math.max(0,p-30),p+q.length+50).trim()+' …',c.title,`data-c="${i}" data-s="${p}" data-e="${p+q.length}"`));return o.length>=40});
    $('#hits').innerHTML=q.length>1?(o.length?'<br>'+box(...o):'<p class="hint">Nichts gefunden.</p>'):''};
}
const looks=[['papier','Papier','#efebe6','#1d1b19'],['hell','Weiß','#fff','#151515'],['grau','Grau','#3a3a3d','#ededf0'],['nacht','Nacht','#000','#bdbdc2']];
const LAY={
  Webseite:[WEB,'<path d="M4 5h24v22H4zM4 11h24M9 16h14M9 21h9"/>'],
  Papier:[{mode:'scroll',font:'serif',size:18,lh:1.6,rand:'mittel'},'<path d="M8 4h16v24H8zM12 10h8M12 15h8M12 20h5"/>'],
  Buch:[{mode:'seiten',font:'serif',size:19,lh:1.6,rand:'mittel'},'<path d="M16 8C11 5 6 5 3 6v17c4-1 8-1 13 2 5-3 9-3 13-2V6c-3-1-8-1-13 2zM16 8v17"/>'],
  Großschrift:[{mode:'scroll',font:'sans',size:26,lh:1.5,rand:'schmal'},'<path d="M5 25l8-19 8 19M8 18h10M23 25l3-8 3 8"/>']};
const opts=(t,k,o)=>`<div class="grp"><p>${t}</p><div class="opt" style="grid-template-columns:repeat(${o.length},1fr)">${o.map(([v,n,x=''])=>`<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cfg[k])===String(v)}" style="${x}">${n}</button>`).join('')}</div></div>`;
function typeSheet(){
  const el=dlg.querySelector('.sheet'),y=dlg.open&&$('#dt').textContent==='Ansicht'?el.scrollTop:0;
  sheet('Ansicht',(!cur||body?.pdf?opts('PDF anzeigen','pdf',[['web','Als Webseite'],['orig','Original']]):'')+(pd?'':`<div class="grp"><p>Layout</p><div class="opt lay">${Object.entries(LAY).map(([n,[c,i]])=>`<button data-act="layout" data-v="${n}" aria-pressed="${Object.keys(c).every(k=>cfg[k]===c[k])}"><svg viewBox="0 0 32 32">${i}</svg>${n}</button>`).join('')}</div></div>`)+
  opts('Blättern','mode',[['seiten','Seitlich wischen'],['scroll','Nach unten scrollen']])+
  `<div class="grp"><p>Hintergrund</p><div class="looks">${looks.map(l=>`<button data-act="set" data-k="look" data-v="${l[0]}" aria-pressed="${cfg.look===l[0]}" style="background:${l[2]};color:${l[3]}">${l[1]}</button>`).join('')}</div></div>`+
  (pd?`<div class="grp"><p>Vergrößerung</p><div class="opt">${[1,1.5,2].map(z=>`<button data-act="zoom" data-v="${z}" aria-pressed="${zoom===z}">${z*100} %</button>`).join('')}</div></div>`:
  `<div class="grp"><p>Schriftgröße</p><div class="size"><button data-act="size" data-v="-1" aria-label="Kleiner" style="font-size:16px">A</button><b>${cfg.size}</b><button data-act="size" data-v="1" aria-label="Größer" style="font-size:25px">A</button></div></div>`+
  opts('Schrift','font',[['serif','Buch'],['sans','Klar'],['system','System']].map(f=>[...f,'font-family:'+FONT[f[0]]]))+
  opts('Zeilenabstand','lh',[[1.35,'Eng'],[1.5,'Normal'],[1.6,'Luftig'],[1.85,'Weit']])+
  opts('Seitenrand','rand',[['schmal','Schmal'],['mittel','Mittel'],['breit','Breit']])+opts('Ausrichtung','al',[['links','Links'],['block','Blocksatz']]))+
  opts('Leiste unten','bar',[['web','Wie im Browser'],['kurz','Nur kurz'],['aus','Aus']]));
  el.scrollTop=y;
}

/* ---------- Karten ---------- */
let L=null;
function learn(id){const b=by(id);let q=b.cards.map((c,i)=>i).filter(i=>(b.box?.[b.cards[i].f]||0)<3);if(!q.length)q=b.cards.map((c,i)=>i);for(let i=q.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[q[i],q[j]]=[q[j],q[i]]}L={b,q,n:q.length,back:false};cardView()}
function cardView(){
  if(!L.q.length)return sheet('Geschafft',`<p>${L.n===1?'Die Karte sitzt':`Alle ${L.n} Karten dieser Runde sitzen`}. Eine Karte gilt als sicher, wenn du sie in drei Runden gewusst hast.</p><button class="btn" data-act="learn" data-id="${L.b.id}">Noch eine Runde</button><button class="btn two" data-act="dclose">Fertig</button>`);
  const c=L.b.cards[L.q[0]];
  sheet(L.q.length===1?'Letzte Karte':`Noch ${L.q.length} Karten`,L.back?`<div class="card back">${esc(c.a)}</div><div class="pair"><button class="btn two" data-act="again">Nochmal</button><button class="btn" data-act="knew">Gewusst</button></div>`:`<button class="card" data-act="flip">${esc(c.f)}</button><button class="btn two" data-act="flip">Antwort zeigen</button>`);
}

/* ---------- Sicherung ---------- */
const b64=buf=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(new Blob([buf]))});
let bak=null;
async function backup(){
  const parts=['{"app":"lesewerkstatt","v":1,"items":['];let first=true;
  for(const m of books){const b=await store.body(m.id);if(!b)continue;parts.push((first?'':',')+JSON.stringify({m,b:b.pdf?{id:b.id,pdf64:await b64(b.pdf)}:b}));first=false}
  parts.push('],"folders":'+JSON.stringify(folders())+'}');const d=new Date(),n=`Lesewerkstatt ${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  bak=new File(parts,n,{type:'application/json'});sheet('Sicherung bereit',`<p>${books.length} Dateien mit Lesestand, Markierungen und Karten. Wähle gleich „In Dateien sichern“.</p><button class="btn" data-act="share">Datei sichern</button>`);
}
$('#bfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
  const j=JSON.parse(await f.text());if(j.app!=='lesewerkstatt')throw 0;
  for(const{m,b}of j.items){
    if(!/^[a-z0-9]+$/.test(m.id))continue;
    if(b.pdf64){b.pdf=Uint8Array.from(atob(b.pdf64),c=>c.charCodeAt(0)).buffer;delete b.pdf64}else b.chapters.forEach(c=>c.html=clean(c.html));
    if(m.cover&&!/^data:image\//.test(m.cover))delete m.cover;
    m.marks=(m.marks||[]).filter(x=>/^[a-z0-9]+$/.test(x.id));m.bms=(m.bms||[]).filter(x=>/^[a-z0-9]+$/.test(x.id));
    await store.put(m,b);books=books.filter(x=>x.id!==m.id);books.push(m)}
  if(Array.isArray(j.folders))keep([...folders(),...j.folders.filter(f=>typeof f==='string')]);
  shut();lib();toast('Sicherung wiederhergestellt')}catch{toast('Das ist keine lesbare Sicherung dieser App.')}};

/* ---------- Aktionen ---------- */
const framed=(()=>{try{return self.top!==self}catch{return true}})();
const A={
  add:()=>sheet('Datei hinzufügen',box(row('pick','Dateien-App','','','','folder'),row('pick','iCloud Drive','','','','cloud'),row('via','AirDrop','','data-v="AirDrop"','','air'),row('via','Aus anderer App','','data-v="Aus anderer App"','','app'),row('scan','Scannen (Kamera)','','','','scan'),row('nf','Neuer Ordner','','','','folder'))+box(row('paste','Text einsetzen','','','','pen'),row('prompt','KI-Vorlage kopieren','','','','spark'))+'<p class="hint mid">Unterstützte Formate:<br>PDF, EPUB, TXT, DOCX und mehr.</p>'),
  via:d=>sheet(d.v,`<p>${d.v==='AirDrop'?'Nimm die Datei per AirDrop an und wähle „Dateien“ als Ziel.':'Tippe in der anderen App auf Teilen und dann auf „In Dateien sichern“.'} Danach holst du sie hier mit einem Tipp herein.</p><button class="btn" data-act="pick">Datei auswählen</button>`),
  scan:()=>{scans=[];$('#db').innerHTML='';$('#cam').click()},shot:()=>$('#cam').click(),
  scanSave:async()=>{if(!scans.length)return;const t=$('#sn').value.trim()||'Scan',b=await pdfOf(scans);await importFile(new File([b],t.replace(/[\/\\]/g,'-')+'.pdf'));scans.forEach(x=>URL.revokeObjectURL(x.u));scans=[];shut();lib();toast('Scan gespeichert')},
  nf:d=>sheet('Neuer Ordner',`<label>Name<input id="fn" placeholder="z. B. KFZ, Verhandeln, Prüfung"></label><button class="btn" data-act="nfSave" data-id="${d.id||''}">Ordner anlegen</button>`),
  nfSave:async d=>{const n=$('#fn').value.trim();if(!n)return toast('Bitte gib einen Namen ein.');if(folders().includes(n)&&!d.id)return toast('Diesen Ordner gibt es schon.');keep([...folders(),n]);if(d.id){by(d.id).shelf=n;await save(by(d.id))}else shelf='';shut();lib()},
  folder:d=>{shelf=d.s;$('#q').value='';lib();scrollTo(0,0)},up:()=>{shelf='';lib()},tab:d=>{if(tab===d.v)shelf='';tab=d.v;$('#q').value='';lib();scrollTo(0,0)},
  fmore:d=>sheet(d.s,box(row('fname','Umbenennen','',`data-s="${esc(d.s)}"`,'','pen'),row('fdel','Ordner auflösen','Die Dateien darin bleiben erhalten',`data-s="${esc(d.s)}"`,'warn','bin'))),
  fname:d=>sheet('Ordner umbenennen',`<label>Name<input id="fn" value="${esc(d.s)}"></label><button class="btn" data-act="fnameSave" data-s="${esc(d.s)}">Speichern</button>`),
  fnameSave:async d=>{const n=$('#fn').value.trim();if(!n)return toast('Bitte gib einen Namen ein.');keep(folders().map(f=>f===d.s?n:f));for(const b of books)if(b.shelf===d.s){b.shelf=n;await save(b)}shut();lib()},
  fdel:async d=>{keep(folders().filter(f=>f!==d.s));for(const b of books)if(b.shelf===d.s){b.shelf='';await save(b)}shut();lib()},
  sort:()=>sheet('Sortieren',box(...Object.entries(SORT).map(([k,v])=>row('sortBy',v[0],'',`data-v="${k}"`,cfg.sort===k?'on':'')))),
  sortBy:d=>{cfg.sort=d.v;LS.set('cfg2',cfg);shut();lib()},
  fav:async d=>{const b=by(d.id);b.fav=!b.fav;await save(b);shut();lib();toast(b.fav?'Zu Favoriten hinzugefügt':'Aus Favoriten entfernt')},
  move:d=>{const b=by(d.id);sheet('Verschieben',box(row('moveTo','PDFs (kein Ordner)','',`data-id="${d.id}" data-s=""`,b.shelf?'':'on','doc'),...folders().map(f=>row('moveTo',f,'',`data-id="${d.id}" data-s="${esc(f)}"`,b.shelf===f?'on':'','folder')))+box(row('nf','Neuer Ordner','',`data-id="${d.id}"`,'','folder')))},
  moveTo:async d=>{const b=by(d.id);keep(folders());b.shelf=d.s;await save(b);shut();lib()},
  help:()=>sheet('So funktioniert die App',`<p><b>Zurück zu den Dateien:</b> Wische beim Lesen vom linken Bildschirmrand nach rechts.</p><p><b>Leiste unten:</b> Sie funktioniert wie im Browser. Beim Runterscrollen wird sie klein, beim Hochscrollen wieder groß. Der Name öffnet Inhalt und Suche, die drei Punkte öffnen Lesezeichen und Ansicht.</p><p><b>PDFs:</b> Sie erscheinen als Webseite mit fließendem Text. Unter „Ansicht“ schaltest du auf das Original um.</p><p><b>Blättern:</b> Unter „Ansicht“ wählst du, ob du nach unten scrollst oder seitlich wischst.</p><p><b>Markieren:</b> Halte ein Wort gedrückt, wähle die Stelle aus und tippe auf „Markieren“. In der Originalansicht einer PDF geht das nicht.</p><p><b>Lernkarten:</b> Sie entstehen von selbst aus Zeilen, die mit „Frage:“ und „Antwort:“ beginnen.</p>`),
  menu:()=>{R.classList.remove('mini','peek');R.classList.add('tools-on')},addr:()=>R.classList.contains('mini')?R.classList.remove('mini'):toc(),
  pick:()=>$('#file').click(),paste:()=>editor(),
  prompt:async()=>{try{await navigator.clipboard.writeText(PROMPT);toast('Kopiert. Füge es in deine KI ein und ersetze [THEMA].')}catch{sheet('KI-Vorlage',`<textarea readonly id="pr">${esc(PROMPT)}</textarea>`);$('#pr').select()}},
  saveText:async d=>{const x=$('#ex').value;if(!x.trim())return toast('Bitte zuerst einen Text einsetzen.');const s=fromMd(x),o=d.id&&by(d.id);
    const t=$('#et').value.trim()||s.title||'Ohne Titel';
    try{const changed=o&&(await store.body(o.id))?.src!==x;await add({title:t,shelf:$('#es').value.trim(),kind:'md'},{chapters:s.chapters,src:x},o?{...o,...(changed?{marks:[],bms:[],pos:null,prog:0}:{})}:undefined);if(!o)LS.set('draft',null);shut();lib();toast('Gespeichert')}catch(e){toast(e.message)}},
  open:d=>openBook(d.id),close:closeBook,dclose:()=>{shut();if(!cur)lib()},
  more:d=>{const b=by(d.id),x=`data-id="${b.id}"`;sheet(nameOf(b),(b.cards?.length?box(row('learn','Karten lernen',`${due(b)} von ${b.cards.length} noch nicht sicher`,x,'','cards')):'')+box(row('fav',b.fav?'Aus Favoriten entfernen':'Zu Favoriten','',x,b.fav?'on':'','heart'),row('move','In Ordner verschieben',b.shelf||'',x,'','folder'),b.kind==='md'?row('edit','Text bearbeiten',b.marks.length?'Änderungen löschen deine Markierungen':'',x,'','doc'):'',row('info','Umbenennen','',x,'','pen'),row('ask','Löschen','',x,'warn','bin')))},
  edit:async d=>editor(by(d.id),(await store.body(d.id)).src),
  info:d=>{const b=by(d.id);$('#db').oninput=null;sheet('Umbenennen',`<label>Name<input id="it" value="${esc(b.title)}"></label><button class="btn" data-act="saveInfo" data-id="${b.id}">Speichern</button>`)},
  saveInfo:async d=>{const b=by(d.id);b.title=$('#it').value.trim()||b.title;await save(b);shut();lib()},
  ask:d=>sheet('Wirklich löschen?',`<p>„${esc(by(d.id).title)}“ wird mit Markierungen und Lernstand von diesem Gerät gelöscht.</p><div class="pair"><button class="btn two" data-act="dclose">Behalten</button><button class="btn" data-act="del" data-id="${d.id}">Löschen</button></div>`),
  del:async d=>{keep(folders());await store.del(d.id);books=books.filter(b=>b.id!==d.id);shut();lib();toast('Gelöscht')},
  backup,restore:()=>$('#bfile').click(),
  share:async()=>{try{if(navigator.canShare?.({files:[bak]}))await navigator.share({files:[bak]});else{const a=document.createElement('a');a.href=URL.createObjectURL(bak);a.download=bak.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}shut()}catch(e){if(e.name!=='AbortError')toast('Sichern hat nicht geklappt.')}},
  prev:()=>turn(-1),next:()=>turn(1),toc,type:typeSheet,
  set:async d=>{cfg[d.k]=d.k==='lh'?+d.v:d.v;look();R.classList.remove('mini','peek');if(d.k==='pdf'&&cur){if(cur.noText&&d.v==='web')toast('Diese PDF enthält keinen lesbaren Text.');else await render()}else if(cur&&!['look','bar'].includes(d.k))relay();typeSheet()},
  layout:d=>{Object.assign(cfg,LAY[d.v][0]);look();cur&&relay();typeSheet()},
  size:d=>{cfg.size=Math.max(14,Math.min(34,cfg.size+ +d.v));look();cur&&relay();typeSheet()},
  zoom:d=>{zoom=+d.v;pdfLay(cur.pos.p);typeSheet()},
  bookmark:()=>{const h=bmHere();if(h)cur.bms=cur.bms.filter(m=>m!==h);else cur.bms.push(pd?{id:uid(),p:cur.pos.p,ch:cur.pos.p-1,frac:0,t:'Seite '+cur.pos.p}:{id:uid(),p:ch+1,ch,frac:page/pages,t:body.chapters[ch].title+', '+Math.round(cur.prog*100)+' %'});$('#bm').classList.toggle('on',!h);save(cur);toast(h?'Lesezeichen entfernt':'Lesezeichen gesetzt')},
  goCh:d=>{shut();show(+d.c)},goP:d=>{shut();pdfGo(+d.p)},
  goBm:d=>{const m=cur.bms.find(x=>x.id===d.m);pd?A.goP({p:m.p}):(shut(),show(m.ch??m.p-1,m.frac||0))},
  goMark:d=>{const m=cur.marks.find(x=>x.id===d.m);shut();show(m.ch);reveal(root().querySelector(`[data-m="${m.id}"]`))},
  goHit:d=>{shut();jump(+d.c,+d.s,+d.e)},
  mark:()=>{if(!marking)return;const m={id:uid(),...marking};cur.marks.push(m);cur.marks.sort((a,b)=>a.ch-b.ch||a.s-b.s);getSelection().removeAllRanges();wrap(m.s,m.e,m.id,'',m.ch);$('#sel').hidden=true;marking=null;save(cur)},
  unmark:d=>{cur.marks=cur.marks.filter(m=>m.id!==d.m);save(cur);shut();unwrap(`mark[data-m="${CSS.escape(d.m)}"]`);status($('#rpos').textContent)},
  learn:d=>learn(d.id),flip:()=>{L.back=true;cardView()},
  again:()=>{const i=L.q.shift();(L.b.box??={})[L.b.cards[i].f]=0;L.q.push(i);(L.miss??=new Set).add(i);L.back=false;save(L.b);cardView()},
  knew:()=>{const i=L.q.shift(),f=L.b.cards[i].f;L.b.box??={};if(!L.miss?.has(i))L.b.box[f]=Math.min(3,(L.b.box[f]||0)+1);L.back=false;save(L.b);cardView()}
};
// pointerdown auf „Markieren“ darf die Auswahl nicht aufheben
$('#sel').addEventListener('pointerdown',e=>e.preventDefault());
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)Promise.resolve(A[b.dataset.act](b.dataset)).catch(x=>{console.error(x);toast('Das hat nicht geklappt. Bitte versuche es noch einmal.')})});
$('#q').oninput=lib;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur)save(cur)});

(async()=>{
  $('#preview').hidden=!framed;
  books=await store.all();
  if(!books.length&&!LS.get('seen',false)){const s=fromMd(SAMPLE);await add({title:s.title,shelf:'Beispiel',kind:'md'},{chapters:s.chapters,src:SAMPLE})}
  LS.set('seen',true);lib();
  if(!framed&&'serviceWorker'in navigator){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!cur&&!dlg.open)location.reload()});navigator.serviceWorker.register('sw.js').catch(()=>{})}
})();
}
