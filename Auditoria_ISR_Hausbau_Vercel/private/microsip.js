/* Read a Microsip Listado de la nómina XLSX entirely in the browser. */
(function(root){
const readU16=(v,o)=>v.getUint16(o,true),readU32=(v,o)=>v.getUint32(o,true);
const textDecoder=new TextDecoder('utf-8');
const moneyRound=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
async function unzip(buffer){
 const bytes=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer), v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length>35*1024*1024)throw Error('El archivo excede 35 MB.');
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(readU32(v,i)===0x06054b50&&i+22+readU16(v,i+20)===bytes.length){end=i;break}}
 if(end<0)throw Error('No es un archivo XLSX válido.');
 let n=readU16(v,end+10), p=readU32(v,end+16);if(n>2000)throw Error('Archivo demasiado complejo.');
 const files=new Map();let expanded=0;
 for(let i=0;i<n;i++){
  if(p+46>bytes.length||readU32(v,p)!==0x02014b50)throw Error('Directorio ZIP inválido.');
  const flags=readU16(v,p+8), method=readU16(v,p+10), size=readU32(v,p+20), full=readU32(v,p+24), nameLen=readU16(v,p+28), extra=readU16(v,p+30), comment=readU16(v,p+32), local=readU32(v,p+42);
  const name=textDecoder.decode(bytes.subarray(p+46,p+46+nameLen));p+=46+nameLen+extra+comment;
  if(!/^xl\/(?:worksheets\/sheet\d+\.xml|sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml\.rels)$/.test(name))continue;
  if(flags&1)throw Error('El archivo está protegido con contraseña.');
  if(local+30>bytes.length||readU32(v,local)!==0x04034b50)throw Error('Archivo XLSX dañado.');
  const start=local+30+readU16(v,local+26)+readU16(v,local+28);
  if(start+size>bytes.length||full>25*1024*1024||expanded+full>40*1024*1024)throw Error('Archivo demasiado grande o dañado.');
  const compressed=bytes.slice(start,start+size);let decoded;
  if(method===0)decoded=compressed;
  else if(method===8)decoded=new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  else throw Error('Compresión ZIP no compatible.');
  if(decoded.length!==full)throw Error('Archivo XLSX dañado.');
  expanded+=decoded.length;files.set(name,textDecoder.decode(decoded));
 }
 return files;
}
const decode=x=>String(x??'').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,v)=>{if(v[0]==='#'){const code=v[1].toLowerCase()==='x'?parseInt(v.slice(2),16):parseInt(v.slice(1),10);return code>=0&&code<=0x10ffff?String.fromCodePoint(code):''}return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[v]}).replace(/_x([0-9A-F]{4})_/gi,(_,x)=>String.fromCharCode(parseInt(x,16)));
const attr=(s,name)=>{const m=s.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')'));return m?decode(m[1]??m[2]):''};
const tags=(s,tag)=>Array.from(s.matchAll(new RegExp('<(?:[\\w.-]+:)?'+tag+'(?:\\s[^>]*?)?>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?'+tag+'\\s*>','g')),m=>m[1]);
const textOf=s=>tags(s,'t').map(decode).join('');
function rowsFromXML(xml,shared){
 const rows=[];
 for(const match of xml.matchAll(/<(?:[\w.-]+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[\w.-]+:)?row\s*>)/g)){
  const cells={};
  for(const m of (match[2]||'').matchAll(/<(?:[\w.-]+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[\w.-]+:)?c\s*>)/g)){
   const col=attr(m[1],'r').match(/^[A-Z]+/i)?.[0]?.toUpperCase(),type=attr(m[1],'t'),value=tags(m[2]||'','v')[0];
   if(!col)continue;
   if(type==='inlineStr')cells[col]=textOf(m[2]||'');else if(value===undefined||value==='')continue;
   else if(type==='s')cells[col]=shared[Number(value)]??'';else if(type==='str')cells[col]=decode(value);else if(Number.isFinite(Number(value)))cells[col]=Number(value);else cells[col]=decode(value);
  }
  rows.push({row:Number(attr(match[1],'r')),cells});
 }
 return rows;
}
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
function payrollDate(t){
 const m=norm(t).match(/(\d{1,2})\s*\/\s*([A-Z]{3}|\d{1,2})\.?\s*\/\s*(\d{4})/);
 if(!m)return '';
 const month=/^\d+$/.test(m[2])?Number(m[2]):'ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC'.split(' ').indexOf(m[2])+1;
 const day=Number(m[1]), year=Number(m[3]);if(!month||month>12||day<1||day>31)return '';
 const date=year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
 return new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date?date:'';
}
const codeOf=v=>String(v??'').trim();
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
function parseReportRows(rows,fileName){
 const employees=[], globalConcepts=[];let current=null,dept='',date='',title=false,grand=null,seenHeader=false;
 for(const entry of rows){
  const c=entry.cells||entry,a=norm(c.A),b=norm(c.B),desc=String(c.C??'').trim();
  if(a.includes('LISTADO DE LA NOMINA'))title=true;
  if(a.startsWith('NOMINA:'))date=payrollDate(c.A)||date;
  if(a==='EMPLEADO'&&norm(c.I)==='SUELDO DIARIO'&&norm(c.K)==='PERCEPCIONES'&&norm(c.N)==='RETENCIONES'){seenHeader=true;current=null;continue}
  if(a.startsWith('DEPARTAMENTO:')){dept=String(c.A).replace(/^Departamento:\s*/i,'');current=null;continue}
  if(/^TOTAL\s+\d+\s+EMPLEADOS?/.test(a)){grand={count:Number(a.match(/\d+/)[0]),gross:c.K,retentions:c.N,cash:c.S};current=null;continue}
  if(grand&&c.B!=null&&desc&&isNum(c.I)&&isNum(c.N)){globalConcepts.push({code:codeOf(c.B),total:c.I,gravable:c.N,exempt:isNum(c.Q)?c.Q:(isNum(c.P)?c.P:0)});continue}
  if(typeof c.A==='string'&&a&&!/^\d+$/.test(a)){current=null;continue}
  if(seenHeader&&/^\d+$/.test(String(c.A??''))&&typeof c.B==='string'&&c.B.trim()&&isNum(c.I)&&isNum(c.K)&&isNum(c.N)&&isNum(c.S)){
   current={number:String(c.A),name:c.B.trim(),department:dept,daily:c.I,gross:c.K,retentions:c.N,inKind:isNum(c.P)?c.P:0,cash:c.S,concepts:[]};employees.push(current);continue;
  }
  if(current&&desc&&c.B!=null&&isNum(c.I))current.concepts.push({code:codeOf(c.B),name:desc,amount:c.I,quantity:isNum(c.J)?c.J:0,unit:String(c.K??'')});
 }
 if(!title||!seenHeader||!date||!employees.length)throw Error('No se reconoce el Listado de la nómina de Microsip. Exporta el reporte completo a XLSX.');
 const ids=new Set();
 for(const e of employees){
  if(ids.has(e.number))throw Error('Número de empleado duplicado: '+e.number+'. Importa un reporte de una sola nómina.');ids.add(e.number);
  const sum=code=>moneyRound(e.concepts.filter(x=>code.includes(x.code)).reduce((s,x)=>s+x.amount,0));
  e.salaryActual=sum(['101','102']); e.attendance=sum(['1BA']);e.production=sum(['BPT']);e.extraBonus=sum(['038.','038']);e.extraAmount=sum(['104']);e.extraHours=e.concepts.filter(x=>x.code==='104').reduce((s,x)=>s+x.quantity,0);
  const isr=e.concepts.filter(x=>x.code==='201');e.isr=isr.length?moneyRound(isr.reduce((s,x)=>s+x.amount,0)):null;
  e.social=sum(['202','202H']);e.weekly=moneyRound(e.daily*7);
 }
 // Resolve individual bases only where the totals make the allocation unambiguous.
 const categories=new Map();
 for(const g of globalConcepts){
  const recipients=employees.filter(e=>e.concepts.some(c=>c.code===g.code&&c.amount!==0));
  const check=moneyRound(employees.reduce((total,e)=>total+e.concepts.filter(c=>c.code===g.code).reduce((s,c)=>s+c.amount,0),0));
  if(Math.abs(check-g.total)>.02||Math.abs(g.gravable+g.exempt-g.total)>.02||g.total<=0)continue;
  categories.set(g.code,{...g,sole:recipients.length===1?recipients[0].number:null});
 }
 for(const e of employees){
  let recognized=0,taxable=0,exempt=0,unknown=false;
  for(const c of e.concepts){
   const group=categories.get(c.code);if(!group)continue;recognized+=c.amount;
   if(Math.abs(group.exempt)<.005)taxable+=c.amount;
   else if(Math.abs(group.gravable)<.005)exempt+=c.amount;
   else if(group.sole===e.number){taxable+=group.gravable;exempt+=group.exempt}
   else unknown=true;
  }
  if(!unknown&&Math.abs(recognized-e.gross)<.02&&Math.abs(taxable+exempt-e.gross)<.02){e.taxable=moneyRound(taxable);e.exempt=moneyRound(exempt);e.taxBasis='Reporte por concepto'}
  else {e.taxable=null;e.exempt=null;e.taxBasis='Falta desglose individual'}
 }
 const sums=Object.fromEntries(['gross','retentions','cash'].map(k=>[k,moneyRound(employees.reduce((s,e)=>s+e[k],0))]));
 sums.isr=moneyRound(employees.reduce((s,e)=>s+(e.isr??0),0));sums.count=employees.length;
 if(grand&&(grand.count!==employees.length||['gross','retentions','cash'].some(k=>isNum(grand[k])&&Math.abs(grand[k]-sums[k])>.02)))throw Error('El total del reporte no coincide con los empleados leídos. No se guardó el archivo.');
 return {date,fileName,employees,sums,matchedTotal:!!grand};
}
async function parseMicrosipXlsx(buffer,fileName){
 const files=await unzip(buffer),ss=tags(files.get('xl/sharedStrings.xml')||'','si').map(textOf);
 let lastError;for(const [path,xml] of files){if(!/^xl\/worksheets\/sheet\d+\.xml$/.test(path))continue;try{return parseReportRows(rowsFromXML(xml,ss),fileName)}catch(err){lastError=err}}
 throw lastError||Error('No se encontró una hoja de nómina.');
}
root.MicrosipImport={parseMicrosipXlsx,parseReportRows,rowsFromXML};
if(typeof module!=='undefined')module.exports=root.MicrosipImport;
})(typeof globalThis==='undefined'?window:globalThis);
