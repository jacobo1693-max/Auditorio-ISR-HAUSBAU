import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const files = new Map([
  ['index.html','text/html; charset=utf-8'],
  ['tax.js','text/javascript; charset=utf-8'],
  ['app.js','text/javascript; charset=utf-8'],
  ['microsip.js','text/javascript; charset=utf-8'],
  ['sim-engine.js','text/javascript; charset=utf-8'],
  ['catalog.js','text/javascript; charset=utf-8'],
  ['weekly.js','text/javascript; charset=utf-8']
]);
const digest = v => createHash('sha256').update(v).digest();
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'Vary': 'Authorization',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
const respond = (body,status,extra={}) => new Response(body,{status,headers:{...headers,...extra}});
function authorized(header,user,password) {
 if (!header || !/^Basic [A-Za-z0-9+/]+={0,2}$/i.test(header) || header.length>4096) return false;
 try {
   const actual=Buffer.from(header.slice(6),'base64');
   return timingSafeEqual(digest(actual),digest(Buffer.from(user+':'+password,'utf8')));
 } catch { return false; }
}
function assetName(url) {
  const u=new URL(url);
  if (u.pathname==='/'||u.pathname==='/index.html') return 'index.html';
  if (u.pathname==='/api/app') return u.searchParams.get('file')||'index.html';
  return u.pathname.slice(1);
}
async function getAsset(name) {
  try {return await readFile(resolve(process.cwd(),'private',name));}
  catch (error) {
   if(error?.code!=='ENOENT')throw error;
   return await readFile(new URL('../private/'+name,import.meta.url));
  }
}
export async function handle(request,env=process.env) {
 const user=env.APP_USERNAME||'jacob', password=env.APP_PASSWORD||'';
 // Fail closed: no catalog or app content is served until password is configured.
 if (password.length<16 || user.includes(':'))
  return respond('Acceso no configurado. Define APP_PASSWORD (mínimo 16 caracteres) en las variables de entorno de Vercel y vuelve a desplegar.',503,{'Content-Type':'text/plain; charset=utf-8'});
 if (!authorized(request.headers.get('authorization'),user,password))
  return respond('Autenticación requerida.',401,{'WWW-Authenticate':'Basic realm="Hausbau ISR", charset="UTF-8"','Content-Type':'text/plain; charset=utf-8'});
 if (!['GET','HEAD'].includes(request.method))
  return respond('Método no permitido.',405,{'Allow':'GET, HEAD','Content-Type':'text/plain; charset=utf-8'});
 const name=assetName(request.url);
 if(!files.has(name))return respond('Archivo no encontrado.',404,{'Content-Type':'text/plain; charset=utf-8'});
 try {
   const bytes=await getAsset(name);
   return respond(request.method==='HEAD'?null:bytes,200,{'Content-Type':files.get(name)});
 } catch {
   return respond('No se pudo cargar este recurso.',500,{'Content-Type':'text/plain; charset=utf-8'});
 }
}
export default {fetch(request) { return handle(request, process.env); }};
