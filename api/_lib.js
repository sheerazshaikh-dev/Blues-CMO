const BASE=(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const SECRET=process.env.SUPABASE_AUTH_KEY||process.env.SUPABASE_SECRET_KEY;
const LEADS_BASE=(process.env.LEADS_SUPABASE_URL||'').replace(/\/$/,'');
const LEADS_SECRET=process.env.LEADS_SUPABASE_SECRET_KEY;
const ADMIN_EMAIL=(process.env.ADMIN_EMAIL||'').trim().toLowerCase();
function configured(){return Boolean(BASE&&SECRET&&ADMIN_EMAIL)}
function storageConfigured(){return Boolean(LEADS_BASE&&LEADS_SECRET)}
function authHeaders(key,extra={}){return {apikey:key,...(key&&!key.startsWith('sb_')?{Authorization:'Bearer '+key}:{}),...extra}}
function headers(extra={}){return authHeaders(SECRET,extra)}
function json(res,status,body){res.status(status).setHeader('Cache-Control','no-store').json(body)}
function cookie(req){const match=(req.headers.cookie||'').match(/(?:^|;\s*)blues_admin=([^;]+)/);try{return match?decodeURIComponent(match[1]):null}catch{return null}}
function originOk(req){const origin=req.headers.origin;if(!origin)return true;try{const o=new URL(origin),host=req.headers['x-forwarded-host']||req.headers.host;return o.host===host&&(o.protocol==='https:'||process.env.NODE_ENV!=='production')}catch{return false}}
async function request(base,key,path,opts={}){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);try{return await fetch(base+path,{...opts,headers:authHeaders(key,opts.headers||{}),signal:controller.signal})}finally{clearTimeout(timer)}}
function supa(path,opts={}){return request(BASE,SECRET,path,opts)}
function leadSupa(path,opts={}){return request(LEADS_BASE,LEADS_SECRET,path,opts)}
async function adminUser(req){if(!configured())return null;const token=cookie(req);if(!token)return null;const response=await supa('/auth/v1/user',{headers:{Authorization:'Bearer '+token}});if(!response.ok)return null;const user=await response.json();return user?.email?.toLowerCase()===ADMIN_EMAIL?user:null}
function writeCookie(res,token,maxAge){const secure=process.env.NODE_ENV==='production'?'; Secure':'';res.setHeader('Set-Cookie',`blues_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`)}
module.exports={BASE,SECRET,ADMIN_EMAIL,configured,storageConfigured,headers,json,cookie,originOk,supa,leadSupa,adminUser,writeCookie};
