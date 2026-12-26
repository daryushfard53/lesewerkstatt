{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let books=[],shelf='',cur=null,toastT;
const cfg={look:'hell',font:'serif',size:19,mode:'seiten',lh:1.6,rand:'mittel',lib:'cover',...LS.get('cfg',{})};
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

/* ---------- Cover ---------- */
const PAL=[['#ff6a4d','#1b0a05','#ffc2b0','#a92f17'],['#ffd447','#231a00','#fff0b3','#d18a00'],['#bcd3ff','#0f1c52','#ffffff','#5b7fe8'],['#17204f','#ffffff','#5d78f0','#ff6a4d'],['#f6b8d0','#4a0a28','#ffffff','#d23b78'],['#0f6e78','#ffffff','#7fd6d2','#ffd447']];
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const gear=(x,y,r,n)=>{let d='';for(let i=0;i<n*4;i++){const a=(i-.5)/(n*4)*Math.PI*2,q=(i%4<2)?r:r*.84;d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+' '+(y+q*Math.sin(a)).toFixed(1)}return d+'Z'};
const ART=[
 ([,,l,d])=>`<path d="${gear(140,215,92,18)}" fill="${d}"/><circle cx="140" cy="215" r="62" fill="${l}"/><circle cx="140" cy="215" r="24" fill="${d}"/><path d="${gear(38,262,46,11)}" fill="${l}"/><circle cx="38" cy="262" r="17" fill="${d}"/>`,
 ([,,l,d])=>`<circle cx="120" cy="222" r="104" fill="${d}"/><circle cx="120" cy="222" r="92" fill="${l}"/>${[...Array(18)].map((_,i)=>`<circle cx="120" cy="${i%2?146:160}" r="4.5" fill="${d}" transform="rotate(${i*20} 120 222)"/>`).join('')}<circle cx="120" cy="222" r="46" fill="${d}"/><circle cx="120" cy="222" r="17" fill="${l}"/>${[...Array(5)].map((_,i)=>`<circle cx="120" cy="190" r="5" fill="${l}" transform="rotate(${i*72} 120 222)"/>`).join('')}`,
 ([,,l,d])=>[[14,160],[78,196],[142,136]].map(([x,y])=>`<path d="M${x+20} ${y+30}h10l10 200h-30z" fill="${d}"/><path d="M${x} ${y}q25-12 50 0v58q-12 8-15 0h-20q-3 8-15 0z" fill="${l}"/><path d="M${x} ${y+9}h50M${x} ${y+18}h50M${x} ${y+27}h50" stroke="${d}" stroke-width="3"/><circle cx="${x+25}" cy="${y+44}" r="7" fill="${d}"/>`).join(''),
 ([,,l,d])=>`<path d="M0 190C60 150 130 200 200 160V300H0z" fill="${l}"/><path d="M84 176L20 300H190L104 176z" fill="${d}"/><path d="M95 186l-2 16h7l-2-16zM92 216l-3 26h13l-3-26zM87 258l-4 42h24l-4-42z" fill="${l}"/><circle cx="154" cy="136" r="19" fill="${d}"/>`
];
const IDEA=[
 ([,,l,d])=>`<path d="M26 128h104q18 0 18 18v44q0 18-18 18H74l-30 28v-28H26q-18 0-18-18v-44q0-18 18-18z" fill="${l}"/><path d="M92 176h80q18 0 18 18v40q0 18-18 18h-10v28l-30-28H92q-18 0-18-18v-40q0-18 18-18z" fill="${d}"/><path d="M96 204h72M96 224h46" stroke="${l}" stroke-width="7" stroke-linecap="round"/>`,
 ([,,l,d])=>`<path d="M0 262h200v38H0z" fill="${d}"/><circle cx="62" cy="172" r="21" fill="${l}"/><path d="M44 194h36q0 34 16 56H28q16-22 16-56zM22 250h80v14H22z" fill="${l}"/><circle cx="142" cy="140" r="24" fill="${d}"/><path d="M122 164h40q0 48 18 84h-76q18-36 18-84zM98 246h88v18H98z" fill="${d}"/>`,
 ([,,l,d])=>`<path d="M-10 300V214Q40 176 100 214Q160 176 210 214V300z" fill="${l}"/><path d="M100 214V300" stroke="${d}" stroke-width="5"/><path d="M18 226q38-16 66 4M18 246q38-16 66 4M116 230q30-20 66-4M116 250q30-20 66-4" fill="none" stroke="${d}" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="150" r="30" fill="${d}"/>`
];
const CAR=/kfz|auto|motor|brems|getriebe|kuppl|elektr|batterie|fahr|reifen|lenk|achs|diesel|abgas|werkstatt|hybrid|turbo|zünd|lambda/i;
const cover=b=>{if(b.cover)return`<span class="cover"><img alt="${esc(b.title)}" src="${esc(b.cover)}"></span>`;const h=hash(b.title),p=PAL[h%PAL.length];return`<span class="cover" lang="de" style="background:${p[0]};color:${p[1]}"><svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${(a=>a[(h>>>5)%a.length](p))(CAR.test(b.title+' '+(b.shelf||''))?ART:IDEA)}</svg><b>${esc(b.title)}</b></span>`};

/* ---------- Bibliothek ---------- */
const pct=b=>Math.round((b.prog||0)*100);
const due=b=>(b.cards||[]).filter(c=>(b.box?.[c.f]||0)<3).length;
function lib(){
  books.sort((a,b)=>(b.opened||b.added)-(a.opened||a.added));
  const n=books[0];
  $('#now').innerHTML=n?`<button class="now" data-act="open" data-id="${n.id}">${cover(n)}<span><h2 lang="de">${esc(n.title)}</h2><p>${n.opened?pct(n)+' % gelesen':'Noch nicht begonnen'}</p><span class="go">${n.opened?'Weiterlesen':'Lesen'}</span></span></button>`:`<div class="empty"><h2>Dein Regal ist leer</h2><p>Füge eine Datei hinzu oder setze einen Text ein, den du selbst oder mit KI geschrieben hast.</p></div>`;
  const sh=[...new Set(books.map(b=>b.shelf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
  if(shelf&&!sh.includes(shelf))shelf='';
  $('#chips').innerHTML=sh.length?['',...sh].map(s=>`<button data-act="shelf" data-s="${esc(s)}" aria-pressed="${s===shelf}">${esc(s||'Alle')}</button>`).join(''):'';
  const q=$('#q').value.trim().toLowerCase(),l=books.filter(b=>(!shelf||b.shelf===shelf)&&(b.title+' '+(b.author||'')+' '+(b.shelf||'')).toLowerCase().includes(q));
  const list=cfg.lib==='liste';$('#lib').classList.toggle('plain',list);$('#lv').setAttribute('aria-label',list?'Als Cover zeigen':'Als Liste zeigen');$('#lv path').setAttribute('d',list?'M5 4h5v7H5zM14 4h5v7h-5zM5 14h5v6H5zM14 14h5v6h-5z':'M5 6h14M5 12h14M5 18h14');
  const info=b=>`${b.prog>=.995?'Gelesen':b.opened?pct(b)+' %':'Neu'}${b.cards?.length?` · ${b.cards.length} ${b.cards.length===1?'Karte':'Karten'}`:''}`;
  $('#grid').innerHTML=l.map(b=>list?`<div class="book"><button data-act="open" data-id="${b.id}"><b>${esc(b.title)}</b><small>${esc([b.author,b.shelf,info(b)].filter(Boolean).join(' · '))}</small></button><button class="ico" data-act="more" data-id="${b.id}" aria-label="Mehr zu ${esc(b.title)}"><svg viewBox="0 0 24 24"><path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3.4"/></svg></button></div>`:`<div class="book"><button data-act="open" data-id="${b.id}" aria-label="${esc(b.title)} lesen">${cover(b)}</button><div class="meta"><span>${info(b)}</span><button class="ico" data-act="more" data-id="${b.id}" aria-label="Mehr zu ${esc(b.title)}"><svg viewBox="0 0 24 24"><path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3.4"/></svg></button></div></div>`).join('')||(books.length?'<p class="none">Kein Titel passt zu deiner Suche.</p>':'');
}

/* ---------- Dialoge ---------- */
const dlg=$('#dlg');
const sheet=(t,h)=>{$('#dt').textContent=t;$('#db').innerHTML=h;if(!dlg.open)dlg.showModal();dlg.querySelector('.sheet').scrollTop=0};
const shut=()=>{dlg.open&&dlg.close();document.body.append($('#toast'))};
let onBack=false;dlg.addEventListener('pointerdown',e=>{onBack=e.target===dlg});
dlg.addEventListener('click',e=>{if(e.target===dlg&&onBack)shut()});
const row=(act,b,s='',x='',c='')=>`<button class="row ${c}" data-act="${act}" ${x}><b>${esc(b)}</b>${s?`<small>${esc(s)}</small>`:''}</button>`;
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
  r.meta.title||=base;return add({shelf:sh,...r.meta},r.body);
}
$('#file').onchange=async e=>{
  const fs=[...e.target.files];e.target.value='';shut();let ok=0,err='';
  for(const f of fs){toast(`${f.name} wird hinzugefügt`);try{await importFile(f);ok++}catch(x){err=`${f.name}: ${x.message}`}}
  lib();toast(err||(ok===1?'Hinzugefügt':ok+' Dateien hinzugefügt'));navigator.storage?.persist?.().catch(()=>{});
};
function editor(b,src=''){
  const d=b?null:LS.get('draft',null);
  sheet(b?'Text bearbeiten':'Text einsetzen',`<label>Titel<input id="et" value="${esc(b?b.title:d?.t||'')}" placeholder="Kommt sonst aus der ersten Überschrift"></label><label>Regal<input id="es" value="${esc(b?b.shelf:d?.s??shelf)}" placeholder="z. B. KFZ, Verhandeln, Prüfung"></label><label>Text<textarea id="ex" placeholder="Hier einfügen. Zeilen mit # oder ## werden zu Überschriften.">${esc(b?src:d?.x||'')}</textarea></label><button class="btn" data-act="saveText" data-id="${b?.id||''}">Speichern</button>`);
  if(!b)$('#db').oninput=()=>$('#ex')&&LS.set('draft',{t:$('#et').value,s:$('#es').value,x:$('#ex').value});else $('#db').oninput=null;
}

/* ---------- Lesen ---------- */
const view=$('#view'),text=$('#text'),R=$('#reader');
let ch=0,page=0,pages=1,W=1,body=null,pd=null,zoom=1,io=null,marking=null;
const FONT={serif:'Literata,Georgia,serif',sans:'Hanken,system-ui,sans-serif',system:'-apple-system,system-ui,sans-serif'};
function look(){R.dataset.look=cfg.look;R.style.setProperty('--ff',FONT[cfg.font]);R.style.setProperty('--fs',cfg.size+'px');R.style.setProperty('--lh',cfg.lh);R.classList.toggle('scroll',cfg.mode==='scroll');LS.set('cfg',cfg)}
async function openBook(id){
  const b=by(id);let bd;try{bd=await store.body(id)}catch{}
  if(!bd)return toast('Der Inhalt dieses Titels wurde nicht gefunden.');
  cur=b;body=bd;b.opened=Date.now();shut();look();$('#rtitle').textContent=b.title;R.hidden=false;R.classList.remove('calm');$('#lib').inert=true;
  $('#view').hidden=!!bd.pdf;$('#pdf').hidden=!bd.pdf;$('#aa').hidden=false;
  if(bd.pdf){try{pd=await pdfOpen(bd.pdf);await pdfLay(b.pos?.p||1)}catch(e){closeBook();toast(e.message)}}
  else{await document.fonts?.ready;show(Math.min(b.pos?.ch||0,bd.chapters.length-1),b.pos?.frac||0)}
  save(b);
}
function closeBook(){R.hidden=true;$('#lib').inert=false;$('#sel').hidden=true;io?.disconnect();pd?.destroy();pd=null;if(cur)save(cur);cur=null;body=null;full=null;text.innerHTML='';$('#pdf').innerHTML='';lib()}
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
const goto=p=>{const e=text.children[p.ch];view.scrollTop=e.offsetTop+p.frac*e.offsetHeight};
function layout(){
  W=view.clientWidth;const[m,max]=RAND[cfg.rand],pad=Math.max(m,(W-max)/2),v=isScroll();R.style.setProperty('--vh',view.clientHeight+'px');
  Object.assign(text.style,{marginLeft:pad+'px',width:W-2*pad+'px',columnWidth:v?'':W-2*pad+'px',columnGap:v?'':2*pad+'px'});
  if(v){text.style.transform='';text.classList.remove('slide')}else{view.scrollTop=0;pages=Math.max(1,Math.round((text.scrollWidth+2*pad)/W))}
}
function scrolled(){
  if(!cur||pd||!isScroll()||full!==cur.id||view.clientWidth!==W)return;
  const y=view.scrollTop;let c=0;while(c<text.children.length-1&&text.children[c+1].offsetTop<=y+2)c++;
  const e=text.children[c];ch=c;cur.pos={ch:c,frac:Math.max(0,(y-e.offsetTop)/e.offsetHeight)};
  cur.prog=y+view.clientHeight>=view.scrollHeight-4?1:Math.min(1,(y+view.clientHeight)/view.scrollHeight);status(`${body.chapters[c].title} · ${Math.round(cur.prog*100)} %`);later();
}
function place(slide){
  text.classList.toggle('slide',!!slide);text.style.transform=`translateX(${-page*W}px)`;
  const L=cur.len,t=L.reduce((a,b)=>a+b,0),done=L.slice(0,ch).reduce((a,b)=>a+b,0)+L[ch]*(page+1)/pages;
  cur.prog=done/t;cur.pos={ch,frac:page/pages};status(`${body.chapters[ch].title} · ${pages-page-1?`noch ${pages-page-1} ${pages-page-1===1?'Seite':'Seiten'}`:'letzte Seite'}`);later();
}
const status=t=>{$('#rpos span').textContent=t;$('#rpos i').style.width=cur.prog*100+'%';$('#bm').classList.toggle('on',!!bmHere())};
let lt;const later=()=>{clearTimeout(lt);const b=cur;lt=setTimeout(()=>save(b),400)};
const bmHere=()=>cur.bms.find(m=>pd?m.p===cur.pos.p:m.ch===ch&&(isScroll()?Math.abs(m.frac-cur.pos.frac)*root().offsetHeight<view.clientHeight/2:Math.floor(m.frac*pages+.001)===page));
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
  if(a?.href)return;
  if(m){const id=m.dataset.m;return void setTimeout(()=>sheet('Markierung',`<p>${esc(cur.marks.find(x=>x.id===id)?.text)}</p><button class="btn two" data-act="unmark" data-m="${esc(id)}">Markierung entfernen</button>`),80)}
  const f=isScroll()?.5:e.clientX/innerWidth;f<.28?turn(-1):f>.72?turn(1):R.classList.toggle('calm')};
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
function pdfPos(){if(!pd||!cur)return;const b=$('#pdf'),S=side(),y=S?b.scrollLeft+b.clientWidth/2:b.scrollTop+b.clientHeight/3+b.offsetTop;let p=1;for(const d of b.children){if((S?d.offsetLeft:d.offsetTop)<=y)p=+d.dataset.p;else break}if(!S&&b.scrollHeight>b.clientHeight&&b.scrollTop+b.clientHeight>=b.scrollHeight-4)p=pd.numPages;cur.pos={p};cur.prog=p/pd.numPages;status(`Seite ${p} von ${pd.numPages}`);later()}
$('#pdf').addEventListener('scroll',pdfPos,{passive:true});
$('#pdf').addEventListener('click',e=>{const f=side()&&zoom===1?e.clientX/innerWidth:.5;f<.28?turn(-1):f>.72?turn(1):R.classList.toggle('calm')});

/* ---------- Inhalt, Suche, Schrift ---------- */
function toc(){
  sheet('Inhalt',(pd?'':`<input id="find" type="search" placeholder="Im Text suchen" aria-label="Im Text suchen"><div id="hits"></div>`)+
    (cur.cards?.length?row('learn',`Karten lernen`,`${due(cur)} von ${cur.cards.length} noch nicht sicher`,`data-id="${cur.id}"`):'')+
    cur.bms.map(m=>row('goBm','Lesezeichen: '+m.t,'',`data-m="${m.id}"`)).join('')+
    (pd?[...Array(pd.numPages)].map((_,i)=>row('goP','Seite '+(i+1),'',`data-p="${i+1}"`,cur.pos.p===i+1?'on':'')).join(''):body.chapters.map((c,i)=>row('goCh',c.title,'',`data-c="${i}"`,i===ch?'on':'')).join(''))+
    (cur.marks.length?`<h3 style="margin:26px 0 6px">Deine Markierungen</h3>`+cur.marks.map(m=>row('goMark',m.text,body.chapters[m.ch]?.title,`data-m="${m.id}"`)).join(''):''));
  $('#db').oninput=e=>{if(e.target.id!=='find')return;const q=e.target.value.trim().toLowerCase(),o=[];
    if(q.length>1)body.chapters.some((c,i)=>{const t=textOf(c.html),l=t.toLowerCase();let p=-1;while((p=l.indexOf(q,p+1))>=0&&o.length<40)o.push(row('goHit',(p>30?'… ':'')+t.slice(Math.max(0,p-30),p+q.length+50).trim()+' …',c.title,`data-c="${i}" data-s="${p}" data-e="${p+q.length}"`));return o.length>=40});
    $('#hits').innerHTML=q.length>1?o.join('')||'<p>Nichts gefunden.</p>':''};
}
const looks=[['hell','Weiß','#fff','#17181f'],['warm','Warm','#f3e6cf','#3a2c1d'],['grau','Grau','#3b3e4a','#eceef5'],['nacht','Nacht','#000','#b9bcc9']];
const LAY={
  Buch:[{mode:'seiten',font:'serif',size:19,lh:1.6,rand:'mittel'},'<path d="M16 8C11 5 6 5 3 6v17c4-1 8-1 13 2 5-3 9-3 13-2V6c-3-1-8-1-13 2zM16 8v17"/>'],
  Website:[{mode:'scroll',font:'system',size:17,lh:1.5,rand:'mittel'},'<path d="M4 5h24v22H4zM4 11h24M9 16h14M9 21h9"/>'],
  Großschrift:[{mode:'scroll',font:'sans',size:26,lh:1.5,rand:'schmal'},'<path d="M5 25l8-19 8 19M8 18h10M23 25l3-8 3 8"/>']};
const opts=(t,k,o)=>`<div class="grp"><p>${t}</p><div class="opt" style="grid-template-columns:repeat(${o.length},1fr)">${o.map(([v,n,x=''])=>`<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cfg[k])===String(v)}" style="${x}">${n}</button>`).join('')}</div></div>`;
function typeSheet(){
  const el=dlg.querySelector('.sheet'),y=dlg.open&&$('#dt').textContent==='Ansicht'?el.scrollTop:0;
  sheet('Ansicht',(pd?'':`<div class="grp"><p>Layout</p><div class="opt lay">${Object.entries(LAY).map(([n,[c,i]])=>`<button data-act="layout" data-v="${n}" aria-pressed="${Object.keys(c).every(k=>cfg[k]===c[k])}"><svg viewBox="0 0 32 32">${i}</svg>${n}</button>`).join('')}</div></div>`)+
  opts('Blättern','mode',[['seiten','Seitlich wischen'],['scroll','Nach unten scrollen']])+
  `<div class="grp"><p>Hintergrund</p><div class="looks">${looks.map(l=>`<button data-act="set" data-k="look" data-v="${l[0]}" aria-pressed="${cfg.look===l[0]}" style="background:${l[2]};color:${l[3]}">${l[1]}</button>`).join('')}</div></div>`+
  (pd?`<div class="grp"><p>Vergrößerung</p><div class="opt">${[1,1.5,2].map(z=>`<button data-act="zoom" data-v="${z}" aria-pressed="${zoom===z}">${z*100} %</button>`).join('')}</div></div>`:
  `<div class="grp"><p>Schriftgröße</p><div class="size"><button data-act="size" data-v="-1" aria-label="Kleiner" style="font-size:16px">A</button><b>${cfg.size}</b><button data-act="size" data-v="1" aria-label="Größer" style="font-size:25px">A</button></div></div>`+
  opts('Schrift','font',[['serif','Buch'],['sans','Klar'],['system','System']].map(f=>[...f,'font-family:'+FONT[f[0]]]))+
  opts('Zeilenabstand','lh',[[1.35,'Eng'],[1.5,'Normal'],[1.6,'Luftig'],[1.85,'Weit']])+
  opts('Seitenrand','rand',[['schmal','Schmal'],['mittel','Mittel'],['breit','Breit']])));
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
  parts.push(']}');const d=new Date(),n=`Lesewerkstatt ${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  bak=new File(parts,n,{type:'application/json'});sheet('Sicherung bereit',`<p>${books.length} Titel mit Lesestand, Markierungen und Karten. Wähle gleich „In Dateien sichern“.</p><button class="btn" data-act="share">Datei sichern</button>`);
}
$('#bfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
  const j=JSON.parse(await f.text());if(j.app!=='lesewerkstatt')throw 0;
  for(const{m,b}of j.items){
    if(!/^[a-z0-9]+$/.test(m.id))continue;
    if(b.pdf64){b.pdf=Uint8Array.from(atob(b.pdf64),c=>c.charCodeAt(0)).buffer;delete b.pdf64}else b.chapters.forEach(c=>c.html=clean(c.html));
    if(m.cover&&!/^data:image\//.test(m.cover))delete m.cover;
    m.marks=(m.marks||[]).filter(x=>/^[a-z0-9]+$/.test(x.id));m.bms=(m.bms||[]).filter(x=>/^[a-z0-9]+$/.test(x.id));
    await store.put(m,b);books=books.filter(x=>x.id!==m.id);books.push(m)}
  shut();lib();toast('Sicherung wiederhergestellt')}catch{toast('Das ist keine lesbare Sicherung dieser App.')}};

/* ---------- Aktionen ---------- */
const framed=(()=>{try{return self.top!==self}catch{return true}})();
const A={
  add:()=>sheet('Hinzufügen',row('pick','Datei vom Gerät','EPUB, PDF, Word, Markdown, Text oder HTML')+row('paste','Text einsetzen','Selbst geschrieben oder aus einer KI kopiert')+row('prompt','KI-Vorlage kopieren','Damit Kapitel und Lernkarten gleich passen')),
  pick:()=>$('#file').click(),paste:()=>editor(),
  prompt:async()=>{try{await navigator.clipboard.writeText(PROMPT);toast('Kopiert. Füge es in deine KI ein und ersetze [THEMA].')}catch{sheet('KI-Vorlage',`<textarea readonly id="pr">${esc(PROMPT)}</textarea>`);$('#pr').select()}},
  saveText:async d=>{const x=$('#ex').value;if(!x.trim())return toast('Bitte zuerst einen Text einsetzen.');const s=fromMd(x),o=d.id&&by(d.id);
    const t=$('#et').value.trim()||s.title||'Ohne Titel';
    try{const changed=o&&(await store.body(o.id))?.src!==x;await add({title:t,shelf:$('#es').value.trim(),kind:'md'},{chapters:s.chapters,src:x},o?{...o,...(changed?{marks:[],bms:[],pos:null,prog:0}:{})}:undefined);if(!o)LS.set('draft',null);shut();lib();toast('Gespeichert')}catch(e){toast(e.message)}},
  open:d=>openBook(d.id),close:closeBook,dclose:()=>{shut();lib()},
  shelf:d=>{shelf=d.s;lib()},
  more:d=>{const b=by(d.id);sheet(b.title,(b.cards?.length?row('learn','Karten lernen',`${due(b)} von ${b.cards.length} noch nicht sicher`,`data-id="${b.id}"`):'')+(b.kind==='md'?row('edit','Text bearbeiten',b.marks.length?'Wenn du den Text änderst, gehen Markierungen verloren':'',`data-id="${b.id}"`):'')+row('info','Titel und Regal ändern',b.shelf||'Noch in keinem Regal',`data-id="${b.id}"`)+row('ask','Löschen','',`data-id="${b.id}"`,'warn'))},
  edit:async d=>editor(by(d.id),(await store.body(d.id)).src),
  info:d=>{const b=by(d.id);$('#db').oninput=null;sheet('Titel und Regal',`<label>Titel<input id="it" value="${esc(b.title)}"></label><label>Regal<input id="is" value="${esc(b.shelf)}" placeholder="z. B. KFZ, Verhandeln, Prüfung"></label><button class="btn" data-act="saveInfo" data-id="${b.id}">Speichern</button>`)},
  saveInfo:async d=>{const b=by(d.id);b.title=$('#it').value.trim()||b.title;b.shelf=$('#is').value.trim();await save(b);shut();lib()},
  ask:d=>sheet('Wirklich löschen?',`<p>„${esc(by(d.id).title)}“ wird mit Markierungen und Lernstand von diesem Gerät gelöscht.</p><div class="pair"><button class="btn two" data-act="dclose">Behalten</button><button class="btn" data-act="del" data-id="${d.id}">Löschen</button></div>`),
  del:async d=>{await store.del(d.id);books=books.filter(b=>b.id!==d.id);shut();lib();toast('Gelöscht')},
  settings:()=>sheet('Sicherung und Hilfe',(framed?'':row('backup','Sicherung erstellen','Alle Titel in eine Datei, z. B. für iCloud Drive'))+row('restore','Sicherung einspielen','Auch um Titel auf ein anderes Gerät zu bringen')+`<p>Alles liegt nur auf diesem Gerät. Gleiche Titel werden beim Einspielen ersetzt. Löschst du die App, sind auch die Titel weg. Erstelle deshalb ab und zu eine Sicherung.</p><p><b>Beim Lesen:</b> Unter „Aa“ wählst du Layout, Schrift und ob du seitlich wischst oder nach unten scrollst. Beim seitlichen Blättern kannst du auch an den Rand tippen. Tippe in die Mitte, um die Leisten auszublenden. Halte ein Wort gedrückt, um Text zu markieren.</p><p><b>Lernkarten:</b> Sie entstehen von selbst aus Zeilen, die mit „Frage:“ und „Antwort:“ beginnen.</p>`),
  backup,restore:()=>$('#bfile').click(),
  share:async()=>{try{if(navigator.canShare?.({files:[bak]}))await navigator.share({files:[bak]});else{const a=document.createElement('a');a.href=URL.createObjectURL(bak);a.download=bak.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}shut()}catch(e){if(e.name!=='AbortError')toast('Sichern hat nicht geklappt.')}},
  prev:()=>turn(-1),next:()=>turn(1),toc,type:typeSheet,
  set:d=>{cfg[d.k]=d.k==='lh'?+d.v:d.v;look();if(d.k!=='look')relay();typeSheet()},
  layout:d=>{Object.assign(cfg,LAY[d.v][0]);look();relay();typeSheet()},
  libview:()=>{cfg.lib=cfg.lib==='liste'?'cover':'liste';LS.set('cfg',cfg);lib()},
  size:d=>{cfg.size=Math.max(14,Math.min(34,cfg.size+ +d.v));look();relay();typeSheet()},
  zoom:d=>{zoom=+d.v;pdfLay(cur.pos.p);typeSheet()},
  bookmark:()=>{const h=bmHere();if(h)cur.bms=cur.bms.filter(m=>m!==h);else cur.bms.push(pd?{id:uid(),p:cur.pos.p,t:'Seite '+cur.pos.p}:{id:uid(),ch,frac:page/pages,t:body.chapters[ch].title+', '+Math.round(cur.prog*100)+' %'});$('#bm').classList.toggle('on',!h);save(cur);toast(h?'Lesezeichen entfernt':'Lesezeichen gesetzt')},
  goCh:d=>{shut();show(+d.c)},goP:d=>{shut();pdfGo(+d.p)},
  goBm:d=>{const m=cur.bms.find(x=>x.id===d.m);pd?A.goP({p:m.p}):(shut(),show(m.ch,m.frac))},
  goMark:d=>{const m=cur.marks.find(x=>x.id===d.m);shut();show(m.ch);reveal(root().querySelector(`[data-m="${m.id}"]`))},
  goHit:d=>{shut();jump(+d.c,+d.s,+d.e)},
  mark:()=>{if(!marking)return;const m={id:uid(),...marking};cur.marks.push(m);cur.marks.sort((a,b)=>a.ch-b.ch||a.s-b.s);getSelection().removeAllRanges();wrap(m.s,m.e,m.id,'',m.ch);$('#sel').hidden=true;marking=null;save(cur)},
  unmark:d=>{cur.marks=cur.marks.filter(m=>m.id!==d.m);save(cur);shut();unwrap(`mark[data-m="${CSS.escape(d.m)}"]`);status($('#rpos span').textContent)},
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
  if(!framed&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
}
