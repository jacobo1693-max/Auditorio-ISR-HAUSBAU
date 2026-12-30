import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {handle} from '../api/app.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {simulate}=require('../private/sim-engine.js');
const env={APP_USERNAME:'user-test',APP_PASSWORD:'ONLY_TEST_NOT_REAL_0123456789'};
function request(path,auth,method='GET'){
 const headers=auth?{authorization:'Basic '+Buffer.from(auth).toString('base64')}:{};
 return new Request('https://sample.vercel.app'+path,{method,headers});
}
const ok=env.APP_USERNAME+':'+env.APP_PASSWORD;
const assets=['index.html','tax.js','app.js','microsip.js','sim-engine.js','catalog.js','weekly.js'];
test('Sin configuración queda cerrado',async()=>{
 const a=await handle(request('/catalog.js',ok),{});assert.equal(a.status,503);assert(!((await a.text()).includes('initialCatalog')));
});
test('Ningún recurso ni página se sirve sin contraseña',async()=>{
 for(const f of assets){
  for(const path of ['/'+f,'/api/app?file='+f]){
   const a=await handle(request(path),env);assert.equal(a.status,401);assert(!((await a.text()).includes('initialCatalog')));
  }
 }
 assert.equal((await handle(request('/',env.APP_USERNAME+':incorrecto'),env)).status,401);
});
test('Página y recursos protegidos funcionan con acceso correcto',async()=>{
 assert.equal((await handle(request('/',ok),env)).status,200);
 for(const f of assets){
  for(const path of ['/'+f,'/api/app?file='+f]){
   const a=await handle(request(path,ok),env);assert.equal(a.status,200);assert.equal(a.headers.get('cache-control'),'private, no-store, max-age=0');assert((await a.text()).length>0);
  }
 }
});
test('La función no permite leer rutas arbitrarias ni métodos de escritura',async()=>{
 assert.equal((await handle(request('/api/app?file=../package.json',ok),env)).status,404);
 assert.equal((await handle(request('/private/catalog.js',ok),env)).status,404);
 assert.equal((await handle(request('/',ok,'POST'),env)).status,405);
 const a=await handle(request('/catalog.js',ok,'HEAD'),env);assert.equal(a.status,200);assert.equal(await a.text(),'');
});
test('El catálogo conserva a los 66 trabajadores activos y sus fechas',async()=>{
 const js=await readFile(new URL('../private/catalog.js',import.meta.url),'utf8');
 const employees=vm.runInNewContext(js+'\ninitialCatalog;');assert.equal(employees.length,66);assert.equal(new Set(employees.map(e=>e.number)).size,66);
 assert(employees.every(e=>e.name&&e.number&&e.daily>0&&/^\d{4}-\d{2}-\d{2}$/.test(e.hire)&&new Date(e.hire+'T12:00:00Z').toISOString().slice(0,10)===e.hire));
 assert(!employees.some(e=>e.number==='756'));assert.equal(employees.filter(e=>e.normalHours===40).length,3);
});
test('El cálculo neto de bonos conserva el resultado de la versión original',()=>{
 const r=simulate({baseGross:2443,baseExempt:0,extraHours:0,doubleHours:0,hourly:43.625,eligibleHours:0,month:12,monthDays:30.4,method:'weekly',priorBase:0,priorISR:0,subEligible:false,zone:'general',bonus:600,bonusMode:'net'});
 assert.equal(r.bonus.gross,686.37);assert.equal(r.bonus.net,600);
});
test('Solo se publica robots.txt de forma estática',async()=>{
 const cfg=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.equal(cfg.outputDirectory,'public');assert.equal(cfg.functions['api/app.mjs'].includeFiles,'private/**');
 assert(assets.every(f=>cfg.rewrites.some(r=>r.source==='/'+f)));
});

test('La fecha inicial se conserva al importar nóminas y no pisa datos personalizados',async()=>{
 const js=await readFile(new URL('../private/catalog.js',import.meta.url),'utf8');
 const ctx=vm.createContext({});vm.runInContext(js,ctx);
 const emp=vm.runInContext('initialCatalog[0]',ctx);
 const prof=vm.runInContext('employeeProfile(initialCatalog[0].number,{})',ctx);
 assert.equal(prof.hire,emp.hire);
 assert.equal(vm.runInContext("employeeProfile(initialCatalog[0].number,{hire:'2020-01-01',sbc:1000}).hire",ctx),'2020-01-01');
 assert.equal(vm.runInContext("employeeProfile(initialCatalog[0].number,{hire:'',sbc:1000}).hire",ctx),emp.hire);
 assert.equal(vm.runInContext("employeeProfile(initialCatalog[0].number,{hire:'',sbc:1000}).sbc",ctx),1000);
 assert.equal(vm.runInContext("employeeProfile('741',{}).normalHours",ctx),40);
 const expr="[{date:'2026-12-23',employees:[{number:'756',name:'Histórico',daily:565.88,weekly:3961.16}]}]";
 assert.equal(vm.runInContext("mergeEmployeeCatalog("+expr+",'').some(e=>e.number==='756')",ctx),false);
 assert.equal(vm.runInContext("mergeEmployeeCatalog("+expr+",'2026-12-23').some(e=>e.number==='756')",ctx),true);
});

test('Catálogo, nómina importada y registros se ordenan por número de empleado',async()=>{
 const js=await readFile(new URL('../private/catalog.js',import.meta.url),'utf8');
 const ctx=vm.createContext({});vm.runInContext(js,ctx);
 const result=vm.runInContext("mergeEmployeeCatalog().map(e=>e.number).join(',')",ctx).split(',');
 assert.equal(result[0],'8');assert.equal(result.length,66);
 assert(result.every((x,i)=>i===0||Number(result[i-1])<=Number(x)));
 assert.equal(vm.runInContext("sortEmployeesByNumber([{number:'100'},{number:'8'},{number:'91'},{number:'77'}]).map(e=>e.number).join(',')",ctx),'8,77,91,100');
 const merged=vm.runInContext("mergeEmployeeCatalog([{date:'2026-12-30',employees:[{number:'99999',name:'AAA',daily:400,weekly:2800},{number:'7',name:'ZZZ',daily:400,weekly:2800}]}]).map(e=>e.number).join(',')",ctx).split(',');
 assert.equal(merged[0],'7');assert.equal(merged.at(-1),'99999');
 const html=await readFile(new URL('../private/index.html',import.meta.url),'utf8');
 assert(html.indexOf('src="catalog.js"')<html.indexOf('src="app.js"'));
 const weekly=await readFile(new URL('../private/weekly.js',import.meta.url),'utf8');
 assert(weekly.includes('sortEmployeesByNumber(r.employees).filter'));
 const app=await readFile(new URL('../private/app.js',import.meta.url),'utf8');
 assert(app.includes("ordered=orderedRecords()"));assert(app.includes("ordered.filter"));
});
