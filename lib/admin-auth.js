'use strict';
const {createHmac,randomBytes,scrypt,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const derive=promisify(scrypt), lifetime=8*3600;
function configured(env){return Boolean(env.WESTHOFF_ADMIN_USER && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(env.WESTHOFF_ADMIN_PASSWORD_HASH||'') && /^[a-f0-9]{64,}$/.test(env.WESTHOFF_SESSION_SECRET||''));}
function equal(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
async function verify(user,password,env){if(typeof user!=='string'||typeof password!=='string'||password.length>512||user.length>200)return false;const [salt,hash]=env.WESTHOFF_ADMIN_PASSWORD_HASH.split(':');const key=await derive(password,salt,64);return equal(key.toString('hex'),hash)&&equal(user,env.WESTHOFF_ADMIN_USER);}
function sign(payload,env){return createHmac('sha256',env.WESTHOFF_SESSION_SECRET).update(payload).update('\0'+env.WESTHOFF_ADMIN_PASSWORD_HASH+'\0'+env.WESTHOFF_ADMIN_USER).digest('base64url');}
function issue(env,now=Date.now()){const payload=Buffer.from(JSON.stringify({exp:Math.floor(now/1000)+lifetime,nonce:randomBytes(18).toString('hex')})).toString('base64url');return payload+'.'+sign(payload,env);}
function valid(cookie,env,now=Date.now()){try{const token=(cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('westhoff_session='))?.slice(17);if(!token||token.length>512)return false;const parts=token.split('.');if(parts.length!==2||!equal(parts[1],sign(parts[0],env)))return false;const {exp}=JSON.parse(Buffer.from(parts[0],'base64url').toString());return Number.isSafeInteger(exp)&&exp>Math.floor(now/1000)&&exp<=Math.floor(now/1000)+lifetime;}catch{return false;}}
function cookie(token,env){return `westhoff_session=${token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${token?lifetime:0}${env.WESTHOFF_LOCAL_HTTP==='true'&&!env.VERCEL? '':'; Secure'}`;}
module.exports={configured,verify,issue,valid,cookie};
