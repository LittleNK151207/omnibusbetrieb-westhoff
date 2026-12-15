'use strict';
// RFC 7914 scrypt (N=16384, r=8, p=1), with Web Crypto PBKDF2.
const N=16384,R=8,W=32*R;
const rot=(x,n)=>(x<<n)|(x>>>(32-n));
function salsa(b,x){
  x.set(b);
  for(let i=0;i<8;i+=2){
    for(let j=0;j<4;j++){
      const a=j*5,c=(a+4)%16,d=(a+8)%16,e=(a+12)%16;
      x[c]^=rot(x[a]+x[e],7);x[d]^=rot(x[c]+x[a],9);x[e]^=rot(x[d]+x[c],13);x[a]^=rot(x[e]+x[d],18);
    }
    for(let j=0;j<4;j++){
      const a=j*5,k=j*4,c=k+(j+1)%4,d=k+(j+2)%4,e=k+(j+3)%4;
      x[c]^=rot(x[a]+x[e],7);x[d]^=rot(x[c]+x[a],9);x[e]^=rot(x[d]+x[c],13);x[a]^=rot(x[e]+x[d],18);
    }
  }
  for(let i=0;i<16;i++)b[i]=(b[i]+x[i])>>>0;
}
function blockmix(B,Y,T,S){
  T.set(B.subarray(W-16));
  for(let i=0;i<2*R;i++){
    for(let j=0;j<16;j++)T[j]^=B[i*16+j];
    salsa(T,S);
    Y.set(T,((i%2)*R+(i>>>1))*16);
  }
  B.set(Y);
}
async function derive(password,salt){
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
  const pb=(s,len)=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:s,iterations:1},key,len*8);
  const initial=await pb(enc.encode(salt),128*R);
  const view=new DataView(initial),B=new Uint32Array(W),Y=new Uint32Array(W),T=new Uint32Array(16),S=new Uint32Array(16),V=new Uint32Array(N*W);
  for(let i=0;i<W;i++)B[i]=view.getUint32(i*4,true);
  for(let i=0;i<N;i++){V.set(B,i*W);blockmix(B,Y,T,S);}
  for(let i=0;i<N;i++){const j=(B[W-16]&(N-1))*W;for(let k=0;k<W;k++)B[k]^=V[j+k];blockmix(B,Y,T,S);}
  for(let i=0;i<W;i++)view.setUint32(i*4,B[i],true);
  const out=await pb(initial,64);V.fill(0);B.fill(0);Y.fill(0);T.fill(0);S.fill(0);
  return hex(new Uint8Array(out));
}
function hex(a){return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');}
function random(n){return hex(crypto.getRandomValues(new Uint8Array(n)));}
if(typeof module!=='undefined')module.exports={derive};
if(typeof document!=='undefined'){
  const by=id=>document.getElementById(id);
  const status=by('status');
  by('generate').addEventListener('click',async()=>{
    by('generate').disabled=true;by('result').hidden=true;status.textContent='Erstelle Zugangsdaten …';
    try{
      const password=random(24),salt=random(16),hash=await derive(password,salt);
      by('password').value=password;by('hash').value=salt+':'+hash;
      by('result').hidden=false;status.textContent='Fertig. Passworthash: '+by('hash').value.length+' Zeichen. Speichere dein Passwort sicher.';
    }catch(e){status.textContent='Erstellung fehlgeschlagen. Bitte in Safari über HTTPS öffnen.';}
    finally{by('generate').disabled=false;}
  });
  document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
    const field=by(button.dataset.copy);
    try{await navigator.clipboard.writeText(field.value);status.textContent='Kopiert.';}
    catch{field.focus();field.select();status.textContent='Bitte markierten Wert manuell kopieren.';}
  }));
}
