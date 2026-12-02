const COOKIE="hwj_admin";
const enc=new TextEncoder();
function b64url(bytes){let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");}
function fromB64url(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
async function key(secret){return crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
export async function makeSession(secret){const payload=b64url(enc.encode(JSON.stringify({exp:Date.now()+8*60*60*1000})));const k=await key(secret);const sig=new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(payload)));return payload+"."+b64url(sig);}
export async function isAdmin(request,secret){if(!secret)return false;const raw=request.headers.get("Cookie")||"";const token=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);if(!token)return false;const parts=token.split(".");if(parts.length!==2)return false;try{const k=await key(secret);const valid=await crypto.subtle.verify("HMAC",k,fromB64url(parts[1]),enc.encode(parts[0]));if(!valid)return false;const p=JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));return p.exp>Date.now();}catch{return false;}}
export const sessionCookie=(token)=>COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800";
export const clearCookie=()=>COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
