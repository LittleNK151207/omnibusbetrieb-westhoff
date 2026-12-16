'use strict';
// Natural vehicle-number order, preserving leading zeros in the displayed number.
const fleetNumberCollator = new Intl.Collator('de-DE', {numeric:true, sensitivity:'base'});
function compareFleetNumbers(a,b){
  const left=String(a??'').trim(),right=String(b??'').trim();
  if(!left||!right)return Number(!left)-Number(!right);
  return fleetNumberCollator.compare(left,right);
}
const $ = id => document.getElementById(id);
const pages = ['start','neuigkeiten','fuhrpark','auftraege'];
let data = {news:[],fleet:[],jobs:[]};
let loadState = 'loading';
const el = (tag, cls, value) => {const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=String(value);return node;};
const str = x => String(x ?? '').trim();
const lower = x => str(x).toLocaleLowerCase('de-DE');
const formattedDate = x => {if(!/^\d{4}-\d{2}-\d{2}$/.test(str(x)))return '';const d=new Date(x+'T00:00:00Z');return Number.isNaN(+d)?'':new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'UTC'}).format(d);};
const statusClass = x => ['aktiv','im einsatz','verfügbar'].includes(lower(x))?'good':['werkstatt','geplant','pausiert'].includes(lower(x))?'warn':'neutral';
const chip=(label,cls='neutral')=>el('span','chip '+cls,label);
function media(url,label,placeholder=false,tag=''){
  const box=el('div','media');let source='';try{const u=new URL(url);if(u.protocol==='https:')source=u.href;}catch{}
  if(!source&&!placeholder)return null;
  const image=el('img');image.alt=source?label:'Stilisierte Busillustration';image.loading='lazy';image.referrerPolicy='no-referrer';
  function fallback(){box.classList.add('placeholder');image.alt='Stilisierte Busillustration';image.src='./bus.svg';}
  if(source){image.src=source;image.addEventListener('error',()=>{if(placeholder)fallback();else box.remove();},{once:true});}else fallback();
  box.append(image);if(tag)box.append(el('span','media-tag',tag));return box;
}
function specs(entries){const list=el('dl','specs');for(const [key,value] of entries){if(!str(value))continue;const div=el('div');div.append(el('dt','',key),el('dd','',value));list.append(div);}return list;}
function more(label,handler){const b=el('button','card-button',label+'  →');b.type='button';b.addEventListener('click',handler);return b;}
function openDetail(kind,row){const dlg=$('detail');const body=$('detail-body');body.replaceChildren();let heading,fields,photo,description;
  if(kind==='news'){heading=row.title;fields=[['Kategorie',row.category],['Datum',formattedDate(row.date)]];photo=media(row.image,heading);description=row.body||row.summary;}
  if(kind==='fleet'){heading=[row.maker,row.model].filter(Boolean).join(' ');fields=[['Wagennummer',row.number],['Kennzeichen',row.plate],['Fahrzeugtyp',row.type],['Baujahr',row.year],['Status',row.status]];photo=media(row.image,heading,true);description=row.description;}
  if(kind==='jobs'){heading=row.company;fields=[['Auftrag',row.title],['OMSI-Karte',row.map],['Linien',row.lines],['Beginn',formattedDate(row.start)],['Status',row.status]];description=row.description;}
  $('detail-label').textContent={news:'BETRIEBSMELDUNG',fleet:'FAHRZEUGDETAILS',jobs:'AUFTRAGSDETAILS'}[kind];const h=el('h2','',heading||'Details');h.id='detail-title';body.append(h);if(photo)body.append(photo);body.append(specs(fields));if(description)body.append(el('p','',description));dlg.showModal();$('close-detail').focus();}
function newsCard(row){const card=el('article','card');const photo=media(row.image,row.title);if(photo)card.append(photo);const body=el('div','card-content'),meta=el('div','card-meta');meta.append(chip(row.category||'Allgemein'),el('span','',formattedDate(row.date)));body.append(meta,el('h3','',row.title||'Meldung'),el('p','summary',row.summary||row.body||''),more('Weiterlesen',()=>openDetail('news',row)));card.append(body);return card;}
function fleetCard(row){const card=el('article','card');const name=[row.maker,row.model].filter(Boolean).join(' ')||'Fahrzeug';const photo=media(row.image,name,true,row.number?'WAGEN '+row.number:'');card.append(photo);const body=el('div','card-content'),meta=el('div','card-meta');meta.append(chip(row.status||'Ohne Status',statusClass(row.status)),el('span','',row.type||''));body.append(meta,el('h3','',name),specs([['Kennzeichen',row.plate],['Baujahr',row.year]]),more('Fahrzeugdetails',()=>openDetail('fleet',row)));card.append(body);return card;}
function jobCard(row){const card=el('article','job-card'),top=el('div','job-top'),name=el('div');name.append(el('h3','',row.company||'Auftraggeber'),el('small','',row.title||''));top.append(el('span','job-mark','⇄'),name,chip(row.status||'Ohne Status',statusClass(row.status)));card.append(top,specs([['OMSI-Karte',row.map],['Linien',row.lines],['Beginn',formattedDate(row.start)]]));if(row.description)card.append(el('p','',row.description));card.append(more('Auftragsdetails',()=>openDetail('jobs',row)));return card;}
function populate(target,rows,render){const node=$(target);node.replaceChildren();if(!rows.length){node.append(el('div','empty',loadState==='loading'?'Daten werden geladen …':loadState==='error'?'Daten sind momentan nicht verfügbar.':'Keine Einträge gefunden.'));return;}for(const row of rows)node.append(render(row));}
function setOptions(id,rows){const select=$(id),current=select.value;while(select.options.length>1)select.remove(1);const statuses=[...new Set(rows.map(r=>str(r.status)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));for(const s of statuses){const opt=el('option','',s);opt.value=s;select.append(opt);}if(statuses.includes(current))select.value=current;}
function filtered(kind,fields,filter){const search=lower($(kind+'-search').value);const state=filter?$(kind+'-filter').value:'';return data[kind].filter(row=>(!state||row.status===state)&&fields.map(key=>lower(row[key])).join(' ').includes(search));}
function renderLists(){const n=filtered('news',['title','category','summary','body']);const f=filtered('fleet',['number','maker','model','type','plate','year','status'],true);const j=filtered('jobs',['company','title','map','lines','description','status'],true);for(const [kind,rows,renderer] of [['news',n,newsCard],['fleet',f,fleetCard],['jobs',j,jobCard]]){populate(kind+'-list',rows,renderer);$(kind+'-count').textContent=loadState==='ready'?rows.length+' '+(rows.length===1?'Eintrag':'Einträge'):'';}}
// Startseite: ausschließlich Bilder aus dem öffentlichen Fuhrpark.
let heroRows=[],heroIndex=0,heroTimer=null;
let heroPlaying=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function heroSource(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function heroStop(){if(heroTimer!==null){clearInterval(heroTimer);heroTimer=null;}}
function heroSchedule(){heroStop();if(heroPlaying&&heroRows.length>1&&!document.hidden&&!$('start').hidden){heroTimer=setInterval(()=>heroMove(1),6000);}}
function heroDraw(){
  const frame=$('hero-photo-frame'),row=heroRows[heroIndex];
  const img=el('img');img.referrerPolicy='no-referrer';
  $('hero-photo-controls').hidden=heroRows.length<2;
  $('hero-pause').textContent=heroPlaying?'Ⅱ':'▶';
  $('hero-pause').setAttribute('aria-label',heroPlaying?'Automatischen Bildwechsel anhalten':'Automatischen Bildwechsel starten');
  if(!row){frame.classList.remove('has-photo');img.src='./bus.svg';img.alt='Stilisierte Illustration eines Westhoff-Linienbusses';$('hero-photo-kicker').textContent='WESTHOFF / OMSI 2';$('hero-photo-title').textContent='Unsere Fahrzeuge';$('hero-photo-count').textContent=loadState==='loading'?'Fahrzeugfotos werden geladen …':'Fahrzeugfotos folgen.';frame.replaceChildren(img);heroSchedule();return;}
  const name=[row.maker,row.model].filter(Boolean).join(' ')||'Fahrzeug';
  frame.classList.add('has-photo');img.alt=name+(row.number?' – Wagen '+row.number:'');
  $('hero-photo-kicker').textContent=row.number?'WAGEN '+row.number:'UNSER FUHRPARK';$('hero-photo-title').textContent=name;$('hero-photo-count').textContent=(heroIndex+1)+' / '+heroRows.length+' Fahrzeuge';
  img.addEventListener('error',()=>{if(frame.firstChild!==img)return;heroRows.splice(heroIndex,1);heroIndex=heroRows.length?heroIndex%heroRows.length:0;heroDraw();heroSchedule();},{once:true});
  frame.replaceChildren(img);img.src=row.source;
}
function heroMove(delta,manual=false){if(heroRows.length<2)return;if(manual)heroPlaying=false;heroIndex=(heroIndex+delta+heroRows.length)%heroRows.length;heroDraw();if(manual)heroSchedule();}
function renderHero(){heroRows=data.fleet.map(row=>({...row,source:heroSource(row.image)})).filter(row=>row.source);heroIndex=0;heroDraw();heroSchedule();}
$('hero-prev').addEventListener('click',()=>heroMove(-1,true));$('hero-next').addEventListener('click',()=>heroMove(1,true));$('hero-pause').addEventListener('click',()=>{heroPlaying=!heroPlaying;heroDraw();heroSchedule();});
document.addEventListener('visibilitychange',heroSchedule);window.addEventListener('hashchange',()=>queueMicrotask(heroSchedule));
function renderAll(){data.fleet.sort((a,b)=>compareFleetNumbers(a.number,b.number)||Number(a.id)-Number(b.id));renderHero();data.news.sort((a,b)=>str(b.date).localeCompare(str(a.date))||Number(b.id)-Number(a.id));const ready=loadState==='ready';$('stat-buses').textContent=ready?data.fleet.length:'–';$('stat-jobs').textContent=ready?data.jobs.filter(r=>lower(r.status)==='aktiv').length:'–';$('stat-news').textContent=ready?data.news.length:'–';setOptions('fleet-filter',data.fleet);setOptions('jobs-filter',data.jobs);populate('home-news',data.news.slice(0,3),newsCard);populate('home-fleet',data.fleet.slice(0,3),fleetCard);renderLists();}
function notice(message,error=false){const node=$('notice');node.textContent=message;node.classList.toggle('error',error);node.hidden=!message;}
function showPage(){const hash=location.hash.slice(1);const page=pages.includes(hash)?hash:'start';for(const id of pages)$(id).hidden=id!==page;for(const link of document.querySelectorAll('[data-nav]')){const active=link.dataset.nav===page;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}document.title=(page==='start'?'Omnibusbetrieb Westhoff':{neuigkeiten:'Neuigkeiten',fuhrpark:'Fuhrpark',auftraege:'Aufträge'}[page]+' | Omnibusbetrieb Westhoff')+' | OMSI 2';closeMenu();if(hash!=='main')window.scrollTo(0,0);}
const toggle=document.querySelector('.menu-toggle');function closeMenu(){$('nav').classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Menü öffnen');}
toggle.addEventListener('click',()=>{const open=$('nav').classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');});
window.addEventListener('hashchange',showPage);$('close-detail').addEventListener('click',()=>$('detail').close());$('detail').addEventListener('click',event=>{if(event.target===$('detail')){const r=$('detail').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('detail').close();}});for(const kind of ['news','fleet','jobs']){$(kind+'-search').addEventListener('input',renderLists);if($(kind+'-filter'))$(kind+'-filter').addEventListener('change',renderLists);}$('year').textContent=new Date().getFullYear();showPage();renderAll();
async function load(){try{let result;if(location.protocol==='file:'){result={mode:'demo'};}else{const response=await fetch('/api/content',{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw Error('API');result=await response.json();}if(result.mode==='demo'){data=structuredClone(window.WESTHOFF_DEMO);notice('Vorschau · Alle angezeigten Fahrzeuge, Meldungen und Aufträge sind Beispieldaten.');}else if(result.mode==='live'&&['news','fleet','jobs'].every(k=>Array.isArray(result[k]))){data=result;notice('');}else throw Error('Format');loadState='ready';}catch{loadState='error';notice('Die Betriebsdaten konnten nicht geladen werden. Bitte versuche es später erneut.',true);}renderAll();}load();
