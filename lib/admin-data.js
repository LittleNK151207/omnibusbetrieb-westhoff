'use strict';
const {readRows}=require('./baserow');
const fields={news:{Titel:200,Kategorie:100,Datum:'date',Kurztext:1000,Inhalt:20000,Bild:'url'},fleet:{Wagennummer:50,Hersteller:100,Modell:150,Fahrzeugtyp:100,Kennzeichen:50,Baujahr:'year',Status:100,Beschreibung:5000,Bild:'url'},jobs:{Auftraggeber:200,Auftrag:200,Karte:150,Linien:200,Status:100,Beginn:'date',Beschreibung:5000}};
const tableKeys={news:'BASEROW_NEWS_TABLE_ID',fleet:'BASEROW_FLEET_TABLE_ID',jobs:'BASEROW_JOBS_TABLE_ID'};
const own=(o,k)=>Object.hasOwn(o,k);
function err(status,message){return Object.assign(new Error(message),{status});}
function config(kind,env){if(!own(fields,kind))throw err(400,'Unbekannter Bereich.');const id=env[tableKeys[kind]],token=env.BASEROW_ADMIN_API_TOKEN,base=(env.BASEROW_URL||'https://api.baserow.io').replace(/\/+$/,'');let u;try{u=new URL(base);}catch{}if(!/^\d+$/.test(id||'')||!token||!u||u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw err(503,'Baserow-Verwaltung ist nicht konfiguriert.');return {id,token,base};}
function sanitize(kind,input){if(!input||typeof input!=='object'||Array.isArray(input))throw err(400,'Ungültige Eingabe.');const out={};for(const [k,type] of Object.entries(fields[kind])){let v=input[k]??'';if(typeof v!=='string')throw err(400,`Ungültiger Wert: ${k}`);v=v.trim();if(typeof type==='number'&&v.length>type)throw err(400,`${k} ist zu lang.`);if(type==='date'){if(v&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))throw err(400,`Ungültiges Datum: ${k}`);v=v||null;}if(type==='year'){if(v&&(!/^\d{4}$/.test(v)||+v<1900||+v>2100))throw err(400,'Ungültiges Baujahr.');v=v?Number(v):null;}if(type==='url'){if(v){try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||v.length>2000)throw Error();}catch{throw err(400,'Bild benötigt eine gültige HTTPS-URL.');}}}out[k]=v;}const required={news:['Titel'],fleet:['Wagennummer','Hersteller','Modell','Status'],jobs:['Auftraggeber','Auftrag','Status']}[kind];for(const k of required)if(!out[k])throw err(400,`${k} ist erforderlich.`);if(typeof input.Veröffentlicht!=='boolean')throw err(400,'Veröffentlichungsstatus fehlt.');out.Veröffentlicht=input.Veröffentlicht; if(kind==='fleet'&&out.Status.toLowerCase()==='übergeben')throw err(400,'Bitte die Übergabefunktion verwenden.');return out;}
function transferred(row){return Boolean(row.ÜbergebenAn||row.Übergabedatum||String(row.Status?.value??row.Status??'').toLowerCase()==='übergeben');}
function project(kind,row){const out={id:row.id,Veröffentlicht:row.Veröffentlicht===true};for(const k of Object.keys(fields[kind])){const v=row[k];out[k]=v==null?'':Array.isArray(v)?v[0]?.url||'':typeof v==='object'?v.value||'':String(v);}if(kind==='fleet'){out.Foto=Array.isArray(row.Foto)?row.Foto[0]?.url||'':'';out.ÜbergebenAn=String(row.ÜbergebenAn||'');out.Übergabedatum=String(row.Übergabedatum||'');out.transferred=transferred(row);}return out;}
async function request(cfg,fetcher,method,rowId,data){const url=new URL(`${cfg.base}/api/database/rows/table/${cfg.id}/${rowId?rowId+'/':''}`);url.searchParams.set('user_field_names','true');const response=await fetcher(url,{method,headers:{Authorization:`Token ${cfg.token}`,Accept:'application/json','Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(10000),redirect:'error'});if(!response.ok){if(response.status===404)throw err(404,'Eintrag nicht gefunden.');if(response.status===400)throw err(400,'Baserow lehnt die Eingabe ab. Bitte Feldtypen und Auswahlwerte prüfen.');throw err(502,'Baserow konnte den Vorgang nicht ausführen.');}return method==='DELETE'?null:response.json();}
// Fotos werden nur nach erfolgreicher Authentifizierung über execute verarbeitet.
const MAX_PHOTO=1500000;
async function photoValues(cfg,fetcher,kind,values,current=null){
  const data=sanitize(kind,values);
  if(kind!=='fleet')return data;
  if(!own(values,'Bild')&&current)delete data.Bild; // altes URL-Bild unverändert lassen
  if(values.photoRemove===true){
    if(values.photoData)throw err(400,'Bitte entweder ein Foto auswählen oder entfernen.');
    data.Bild='';
    if(!current||own(current,'Foto'))data.Foto=[];
  }
  if(own(values,'photoData')){
    const encoded=values.photoData;
    if(typeof encoded!=='string'||encoded.length>Math.ceil(MAX_PHOTO/3)*4||encoded.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))throw err(400,'Ungültige Fotodaten oder Foto zu groß.');
    const bytes=Buffer.from(encoded,'base64');
    if(bytes.length<4||bytes.length>MAX_PHOTO||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)throw err(400,'Nur gültige JPEG-Fotos sind erlaubt.');
    if(current&&!own(current,'Foto'))throw err(400,'In Baserow fehlt das Datei-Feld Foto.');
    const form=new FormData();
    form.append('file',new Blob([bytes],{type:'image/jpeg'}),'fahrzeugfoto.jpg');
    const response=await fetcher(new URL(cfg.base+'/api/user-files/upload-file/'),{method:'POST',headers:{Authorization:`Token ${cfg.token}`,Accept:'application/json'},body:form,signal:AbortSignal.timeout(20000),redirect:'error'});
    if(!response.ok){console.error('Westhoff Foto-Upload: Baserow HTTP',response.status);throw err(502,'Foto-Upload fehlgeschlagen. Bitte Baserow-Berechtigungen und Speicher prüfen.');}
    const result=await response.json();
    if(!result||result.is_image!==true||typeof result.name!=='string'||!result.name||result.name.length>512)throw err(502,'Baserow hat kein gültiges Bild zurückgegeben.');
    data.Foto=[{name:result.name}];data.Bild='';
  }
  return data;
}
async function execute(body,env=process.env,fetcher=fetch){const {kind,action,id,values}=body,cfg=config(kind,env);if(action==='list')return {rows:(await readRows(cfg.id,cfg.token,cfg.base,fetcher)).map(r=>project(kind,r))};if(action==='create'){const row=await request(cfg,fetcher,'POST',null,await photoValues(cfg,fetcher,kind,values));return {row:project(kind,row)};}if(!['update','delete','transfer'].includes(action)||!Number.isSafeInteger(id)||id<1)throw err(400,'Ungültige Aktion.');const current=await request(cfg,fetcher,'GET',id);if(kind==='fleet'&&transferred(current))throw err(409,'Dieses Fahrzeug wurde bereits übergeben und ist archiviert.');if(action==='delete'){await request(cfg,fetcher,'DELETE',id);return {deleted:true};}if(action==='update'){const row=await request(cfg,fetcher,'PATCH',id,await photoValues(cfg,fetcher,kind,values,current));return {row:project(kind,row)};}if(kind!=='fleet')throw err(400,'Nur Fahrzeuge können übergeben werden.');const receiver=typeof values?.receiver==='string'?values.receiver.trim():'';if(!receiver||receiver.length>200||receiver.toLowerCase()==='omnibusbetrieb westhoff')throw err(400,'Bitte einen anderen Betrieb angeben.');const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const row=await request(cfg,fetcher,'PATCH',id,{Status:'Übergeben',ÜbergebenAn:receiver,Übergabedatum:date,Veröffentlicht:false});return {row:project(kind,row)};}
module.exports={execute,sanitize,transferred};
