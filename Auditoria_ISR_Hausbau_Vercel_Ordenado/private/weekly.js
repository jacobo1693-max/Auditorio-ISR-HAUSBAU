(function(){
const q=id=>document.getElementById(id), val=id=>q(id).value, put=(id,v)=>{q(id).value=v??''}, num=id=>Number(val(id)), checked=id=>q(id).checked, rr=ISRSim.round;
const amount=n=>Number(n).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
const safe=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const line=(label,number,cls='')=>'<div class="amount"><span>'+safe(label)+'</span><strong class="'+cls+'">'+safe(typeof number==='number'?amount(number):number)+'</strong></div>';
const key='hausbau-microsip-v1';let state={reports:[],reviews:{},profiles:{}};
try{const st=JSON.parse(localStorage.getItem(key)||'null');if(st&&Array.isArray(st.reports)&&st.reviews)state={...st,profiles:st.profiles||{}}}catch{}
let reportDate=state.reports[0]?.date||'',record=null,latest=null;
const fields=['wDate','wName','wNumber','wBaseMode','wDaily','wSalary','wNormalHours','wWorked','wSalaryActual','wExisting','wBaseExempt','wExtraHours','wDoubleHours','wDailyHours','wHourly','wEligibleHours','wExtraActual','wExtraExempt','wBonusMode','wBonus','wMethod','wZone','wPriorBase','wPriorISR','wMonthDays','wSubEligible','wMinimum'];
const store=proposal=>{try{localStorage.setItem(key,JSON.stringify(proposal));state=proposal;return true}catch{toast('No se pudo guardar. Descarga un respaldo antes de continuar.');return false}};
function getReport(){return state.reports.find(r=>r.date===reportDate)||null}
function hasPayroll(){return !!record&&Array.isArray(record.concepts)}
function allEmployees(){return mergeEmployeeCatalog(state.reports,reportDate)}
function currentProfile(){return record?employeeProfile(record.number,state.profiles[record.number]):{}}
function setProfile(){const p=currentProfile();put('wHire',p.hire||'');put('wAguinaldo',p.aguinaldo??15);put('wPrima',p.prima??25);put('wVacOverride',p.vacationOverride??'');put('wSBC',p.sbc??'')}
function getProfile(){return {hire:val('wHire'),aguinaldo:num('wAguinaldo'),prima:num('wPrima'),vacationOverride:val('wVacOverride'),sbc:val('wSBC'),normalHours:num('wNormalHours'),dailyHours:num('wDailyHours')}}
function renderIntegration(){
 const h=val('wHire'),date=val('wDate'),p=getProfile();q('wProfileSave').disabled=!record;
 if(!h){q('wFactor').textContent='—';q('wIntegration').textContent='Falta la fecha de alta. No viene en el listado de nómina.';return}
 if(h>date||!date||p.aguinaldo<15||p.prima<25||p.vacationOverride!==''&&Number(p.vacationOverride)<0){q('wFactor').textContent='—';q('wIntegration').textContent='Revisa fecha de alta y prestaciones.';return}
 const year=Number(date.slice(0,4))-Number(h.slice(0,4))-(date.slice(5)<h.slice(5)?1:0);const service=year+1;
 const statutory=service<=5?10+service*2:20+2*Math.ceil((service-5)/5),vac=p.vacationOverride===''?statutory:Number(p.vacationOverride);
 const factor=(365+p.aguinaldo+vac*p.prima/100)/365;
 q('wFactor').textContent=factor.toFixed(6);
 q('wIntegration').textContent=year+' años cumplidos · Año de servicio '+service+' · '+vac+' días de vacaciones '+(p.vacationOverride===''?'proyectados (mínimo)':'capturados')+' · Salario integrado fijo '+amount(num('wDaily')*factor)+(p.sbc!==''?' · SBC registrado '+amount(Number(p.sbc)):' · SBC real no capturado');
}
function saveProfile(){
 if(!record)return;
 const p=getProfile();if(!p.hire){toast('Captura la fecha de alta.');return}
 if(p.hire>val('wDate')||p.aguinaldo<15||p.prima<25){toast('Revisa la fecha y las prestaciones mínimas.');return}
 if(store({...state,profiles:{...state.profiles,[record.number]:p}}))toast('Datos del empleado guardados')
}
function accumulated(number,cutoff){
 const month=cutoff.slice(0,7),year=cutoff.slice(0,4),list=[];
 for(const report of state.reports){const pay=report.payDate||report.date;
  if(pay>=cutoff||(hasPayroll()&&val('wBaseMode')==='reported'&&report.date===reportDate))continue;
  const emp=report.employees.find(e=>e.number===number);if(emp)list.push({pay,emp,confirmed:!!report.paymentConfirmed});
 }
 const sum=l=>({count:l.length,gross:rr(l.reduce((a,x)=>a+x.emp.gross,0)),isr:rr(l.reduce((a,x)=>a+(x.emp.isr??0),0)),taxable:l.every(x=>Number.isFinite(x.emp.taxable))?rr(l.reduce((a,x)=>a+x.emp.taxable,0)):null,datesConfirmed:l.every(x=>x.confirmed),isrKnown:l.every(x=>x.emp.isr!==null&&x.emp.isr!==undefined)});
 return {month:sum(list.filter(x=>x.pay.startsWith(month))),year:sum(list.filter(x=>x.pay.startsWith(year)))};
}
function renderAccum(){
 const a=record?accumulated(record.number,val('wDate')):null;
 q('wUseAccum').disabled=!a||!a.month.count||a.month.taxable===null||!a.month.datesConfirmed||!a.month.isrKnown;
 q('wAccum').innerHTML=a?line('Semanas del mes previamente importadas',String(a.month.count))+line('Percepciones brutas del mes',a.month.gross)+line('Base fiscal del mes',a.month.taxable===null?'Pendiente de desglose':a.month.taxable)+line('ISR retenido del mes',a.month.isr)+line('Semanas del año previamente importadas',String(a.year.count))+line('Percepciones brutas del año',a.year.gross)+line('Base fiscal del año',a.year.taxable===null?'Pendiente de desglose':a.year.taxable)+line('ISR retenido del año',a.year.isr)+(a.month.count&&!a.month.datesConfirmed?'<p class="hint">Confirma las fechas fiscales en Nóminas Microsip antes de usar estos acumulados.</p>':''):'<p class="hint">Selecciona un empleado.</p>';
}
function useAccum(){
 if(!record)return;const a=accumulated(record.number,val('wDate')).month;
 if(!a.count||a.taxable===null||!a.datesConfirmed||!a.isrKnown)return;
 if(!confirm('¿Confirmas que están incluidas todas las nóminas previas del mes, sin pagos pendientes de importar? Si no, captura los acumulados reales de Microsip.'))return;
 put('wPriorBase',a.taxable);put('wPriorISR',a.isr);put('wMethod','monthly');render();
}

function dateLabel(d){const [y,m,day]=String(d).split('-');return day+'/'+m+'/'+y}
function refreshSelects(){
 const opts=state.reports.map(r=>'<option value="'+safe(r.date)+'">'+safe(dateLabel(r.date)+' · '+r.employees.length+' empleados')+'</option>').join('');
 q('wReport').innerHTML='<option value="">Sin nómina (captura manual)</option>'+opts;
 q('pReport').innerHTML='<option value="">Selecciona nómina</option>'+opts;
 put('wReport',reportDate);put('pReport',reportDate);const r=getReport(),previous=record?.number||'';const list=allEmployees();
 q('wEmployee').innerHTML='<option value="">Captura manual</option>'+(list.length?list.map(e=>'<option value="'+safe(e.number)+'">'+safe(e.number+' · '+e.name)+'</option>').join(''):'');
 if(list.some(e=>e.number===previous))put('wEmployee',previous);
 q('wBaseMode').options[1].disabled=!hasPayroll();
 renderReport();
}
function resetFiscal(){put('wPriorBase','');put('wPriorISR','');put('wMonthDays','30.4');put('wMethod','weekly');q('wSubEligible').checked=true;q('wMinimum').checked=false}
function selectReport(date){reportDate=date;record=null;refreshSelects();if(date)put('wDate',getReport()?.payDate||date);selectEmployee('');}
function selectEmployee(number){
 const r=getReport();record=r?.employees.find(e=>e.number===number)||allEmployees().find(e=>e.number===number)||null;
 q('wManual').classList.toggle('hidden',!!record);q('wBaseMode').options[1].disabled=!hasPayroll();
 put('wName',record?.name||'');put('wNumber',record?.number||'');put('wDaily',record?.daily||0);put('wSalary',record?.weekly||0);
 const p=currentProfile();put('wNormalHours',p.normalHours||48);put('wWorked',p.normalHours||48);put('wDailyHours',p.dailyHours||8);setProfile();put('wHourly','');put('wBaseMode','normal');put('wMinimum',false);put('wBonus',0);put('wBonusMode','net');resetFiscal();applyBaseMode();
}
function applyBaseMode(){
 const imported=hasPayroll()&&val('wBaseMode')==='reported';
 if(imported){put('wSalaryActual',record.salaryActual);put('wExisting',rr(record.gross-record.salaryActual-record.extraAmount));put('wExtraHours',record.extraHours);put('wDoubleHours',Math.min(record.extraHours,9));put('wExtraActual',record.extraHours||record.extraAmount?record.extraAmount:'');put('wBonus',0)}
 else{put('wSalaryActual','');put('wExisting',0);put('wExtraHours',0);put('wDoubleHours',0);put('wExtraActual','')}
 put('wBaseExempt',0);put('wEligibleHours',0);put('wExtraExempt','');if(imported&&Number.isFinite(record.exempt)){if(record.extraAmount>0)put('wExtraExempt',record.exempt);else put('wBaseExempt',record.exempt)}render();
}
function importStatus(t){q('wImportStatus').textContent=t}
async function processFile(file){
 if(!file)return;importStatus('Leyendo '+file.name+'…');q('wImport').disabled=true;q('pImport').disabled=true;
 try{
  const r=await MicrosipImport.parseMicrosipXlsx(await file.arrayBuffer(),file.name);const prior=state.reports.find(p=>p.date===r.date);r.payDate=prior?.payDate||r.date;r.paymentConfirmed=prior?.paymentConfirmed||false;
  if(state.reports.some(p=>p.date===r.date)&&!confirm('Ya existe la nómina del '+dateLabel(r.date)+'. ¿Reemplazar solo ese listado? Tus revisiones guardadas se conservan.')){importStatus('Importación cancelada.');return}
  const next={...state,reports:[r,...state.reports.filter(p=>p.date!==r.date)].sort((a,b)=>b.date.localeCompare(a.date))};
  if(!store(next)){importStatus('No se guardó el archivo.');return}
  selectReport(r.date);put('wDate',r.payDate);
  importStatus(r.employees.length+' empleados importados. Percepciones '+amount(r.sums.gross)+' · ISR '+amount(r.sums.isr)+(r.matchedTotal?' · Totales cotejados.':' · Sin total general para cotejo.'));
  view('payroll');toast('Nómina importada correctamente');
 }catch(err){importStatus('No se pudo importar: '+err.message);q('pMessage').textContent='No se pudo importar: '+err.message;toast(err.message)}
 finally{q('wImport').disabled=false;q('pImport').disabled=false;q('wFile').value=''}
}
function renderReport(){
 const r=getReport();
 if(!r){put('pPayDate','');q('pSavePayDate').disabled=true;q('pSummary').innerHTML='<div class="kpi"><label>Empleados del catálogo</label><strong>'+allEmployees().length+'</strong></div>';q('pMessage').textContent='Catálogo inicial precargado. Importa un listado semanal para ver los importes y acumular las nóminas.';const search=val('pSearch').trim().toLowerCase();q('pRows').innerHTML=allEmployees().filter(e=>(e.number+' '+e.name+' '+e.department).toLowerCase().includes(search)).map(e=>'<tr><td><strong>'+safe(e.name)+'</strong><br><small>'+safe(e.number+' · '+e.department)+'</small></td><td class="num">'+amount(e.daily)+'</td><td colspan="4">Fecha de alta: '+safe(employeeProfile(e.number,state.profiles[e.number]).hire||'Pendiente')+'</td><td><button class="outline" data-sim="'+safe(e.number)+'">Simular</button></td></tr>').join('');bindSim();return}
 put('pPayDate',r.payDate||r.date);q('pSavePayDate').disabled=false;
 q('pSummary').innerHTML=[['Empleados',r.sums.count],['Percepciones',amount(r.sums.gross)],['ISR retenido',amount(r.sums.isr)]].map(([l,v])=>'<div class="kpi"><label>'+safe(l)+'</label><strong>'+safe(v)+'</strong></div>').join('');
 q('pMessage').textContent=r.fileName+' · '+dateLabel(r.date)+' · Neto en efectivo '+amount(r.sums.cash)+(r.matchedTotal?' · Totales cotejados con el reporte.':' · Total general no disponible.')+(r.paymentConfirmed?' · Fecha de pago confirmada.':' · Pendiente confirmar fecha fiscal de pago.');
 const search=val('pSearch').trim().toLowerCase();
 q('pRows').innerHTML=sortEmployeesByNumber(r.employees).filter(e=>(e.number+' '+e.name+' '+e.department).toLowerCase().includes(search)).map(e=>'<tr><td><strong>'+safe(e.name)+'</strong><br><small>'+safe(e.number+' · '+e.department)+'</small></td><td class="num">'+amount(e.daily)+'</td><td class="num">'+amount(e.gross)+'</td><td class="num">'+(e.isr==null?'Sin dato':amount(e.isr))+'</td><td class="num">'+(Number.isFinite(e.taxable)?amount(e.taxable):'Pendiente')+' <button data-basis="'+safe(e.number)+'" class="outline" style="padding:4px 8px">Editar</button></td><td class="num">'+amount(e.cash)+'</td><td><button class="outline" data-sim="'+safe(e.number)+'">Simular</button></td></tr>').join('')||'<tr><td colspan="6" class="empty">No hay coincidencias.</td></tr>';
 bindSim();q('pRows').querySelectorAll('[data-basis]').forEach(btn=>btn.onclick=()=>{const e=r.employees.find(x=>x.number===btn.dataset.basis);const input=prompt('Importe exento total según CFDI de '+e.name+' (0 si todo es gravado):',Number.isFinite(e.exempt)?String(e.exempt):'');if(input===null)return;if(input.trim()===''||!Number.isFinite(Number(input))||Number(input)<0||Number(input)>e.gross){toast('Importe exento inválido');return}const ex=rr(Number(input));const updated={...r,employees:r.employees.map(x=>x.number===e.number?{...x,exempt:ex,taxable:rr(x.gross-ex),taxBasis:'Confirmado por usuario'}:x)};if(store({...state,reports:state.reports.map(x=>x.date===r.date?updated:x)})){record=updated.employees.find(x=>x.number===record?.number)||record;renderReport();render();toast('Base fiscal guardada')}});
}
function bindSim(){q('pRows').querySelectorAll('[data-sim]').forEach(btn=>btn.onclick=()=>{put('wEmployee',btn.dataset.sim);selectEmployee(btn.dataset.sim);view('weekly')});
}
function formData(){
 const date=val('wDate'),month=Number(date.slice(5,7));
 const daily=num('wDaily'),salary=num('wSalary'),hours=num('wNormalHours'),worked=num('wWorked'),reported=val('wSalaryActual');
 const baseSalary=reported!==''?num('wSalaryActual'):hours>0?rr(salary*worked/hours):0;
 const baseGross=rr(baseSalary+num('wExisting'));
 const hourly=val('wHourly')!==''?num('wHourly'):daily/num('wDailyHours');
 const method=val('wMethod'),priorKnown=val('wPriorBase')!==''&&val('wPriorISR')!=='';
 const s={date,month,daily,salary,hours,worked,baseSalary,baseGross,baseExempt:num('wBaseExempt'),extraHours:num('wExtraHours'),doubleHours:num('wDoubleHours'),hourly,eligibleHours:num('wEligibleHours'),extraAmount:val('wExtraActual'),extraExemptOverride:val('wExtraExempt'),minimumWorker:checked('wMinimum'),bonusMode:val('wBonusMode'),bonus:num('wBonus'),method,zone:val('wZone'),priorKnown,priorBase:num('wPriorBase'),priorISR:num('wPriorISR'),monthDays:num('wMonthDays'),subEligible:checked('wSubEligible')};
 if(!/^2026-\d\d-\d\d$/.test(date)||month<1||month>12)throw Error('Solo se han verificado las tarifas de 2026. Selecciona una fecha de pago de 2026.');
 if(!Number.isFinite(hourly)||num('wDailyHours')<=0||hours<=0||worked>hours||worked<0)throw Error('Verifica las horas de jornada y las horas pagadas.');
 if(fields.filter(id=>q(id).type==='number'&&id!=='wPriorISR').some(id=>num(id)<0||!Number.isFinite(num(id))))throw Error('Revisa los importes y horas. No pueden ser negativos.');
 if(s.baseExempt>s.baseGross)throw Error('La parte exenta no puede superar las percepciones de base.');
 if(s.doubleHours>s.extraHours||s.doubleHours>9||s.eligibleHours>s.doubleHours)throw Error('Verifica las horas dobles (máximo 9) y las horas elegibles.');
 if(s.monthDays<=0||s.monthDays>30.4)throw Error('Los días acumulados del mes deben estar entre 0 y 30.4.');
 if(s.method==='monthly'&&!priorKnown)throw Error('Para el método acumulado mensual captura ingresos gravados e ISR previos del mismo mes. Captura 0 si no hubo pagos.');
 if(s.extraHours===0&&Number(s.extraAmount)>0)throw Error('Captura también las horas extras del importe real.');
 if(s.extraHours>0&&hourly<=0&&s.extraAmount==='')throw Error('Captura un sueldo diario o una tarifa ordinaria por hora.');
 if(s.extraExemptOverride!==''&&Number(s.extraExemptOverride)>(s.extraAmount!==''?Number(s.extraAmount):rr(s.doubleHours*hourly*2+(s.extraHours-s.doubleHours)*hourly*3))+.01)throw Error('La parte exenta de horas extras no puede superar su importe.');
 if(baseGross<=0)throw Error('Captura un sueldo o selecciona un empleado.');
 return s;
}
function render(){
 renderIntegration();renderAccum(); q('wTripleHours').textContent=Math.max(0,num('wExtraHours')-num('wDoubleHours')).toFixed(2)+' h';
 q('wManual').classList.toggle('hidden',!!record);
 q('wBaseMode').options[1].disabled=!hasPayroll();
 if(record){
  q('wEmployeeInfo').textContent='Sueldo diario de Microsip: '+amount(record.daily)+' · Sueldo semanal normal: '+amount(record.weekly)+(hasPayroll()?' · Nómina '+dateLabel(reportDate):' · Catálogo de personal')+'.';
  q('wSourceDetail').innerHTML=hasPayroll()?'<details class="w-detail"><summary>Ver percepciones y deducciones originales</summary><div class="scroll"><table><thead><tr><th>Concepto</th><th class="num">Monto</th><th class="num">Cantidad</th></tr></thead><tbody>'+record.concepts.map(c=>'<tr><td>'+safe(c.code+' · '+c.name)+'</td><td class="num">'+amount(c.amount)+'</td><td class="num">'+safe(c.quantity?c.quantity+' '+c.unit:'—')+'</td></tr>').join('')+'</tbody></table></div></details>':'';
 }else{q('wEmployeeInfo').textContent='El sueldo normal se obtiene del diario × 7; puedes sobrescribir ambos importes.';q('wSourceDetail').innerHTML=''}
 try{
  const s=formData(),r=ISRSim.simulate(s);latest={s,r};
  q('wGrossBonus').textContent=amount(r.bonus.gross);q('wNetGoal').textContent='Bono neto adicional: '+amount(r.bonus.net);
  q('wTotals').innerHTML=line('Sueldo y percepciones de base',r.baseGross)+line('ISR sin horas extra ni bono adicional',r.baseISR)+line('Base después de ISR',r.baseNet)+line('Total percepciones con extras y bono',r.totalGross)+line('Total gravado',r.totalTaxable)+line('ISR estimado total',r.totalISR,'w-diff')+line('Neto después de ISR (sin otras deducciones)',r.totalNetISR,'w-diff')+line('Aumento neto después de ISR',r.increaseNet);
  q('wExtraResults').innerHTML=line('Tarifa ordinaria por hora',r.hourly)+line('Horas dobles / triples',r.double.toFixed(2)+' / '+r.triple.toFixed(2))+line('Horas extra brutas',r.grossExtra)+line('Exento de horas extra',r.extraExempt)+line('ISR adicional de horas extra',r.extraISR)+line('Horas extra después de ISR',r.extraNet,'w-diff')+line('Bono bruto',r.bonus.gross)+line('ISR adicional del bono',r.bonus.isr)+line('Bono neto después de ISR',r.bonus.net,'w-diff')+line('Subsidio aplicado en cálculo',r.subsidy);
  const same=hasPayroll()&&val('wBaseMode')==='reported'&&Math.abs(r.baseGross+r.grossExtra-record.gross)<.011&&record.isr!==null;
  q('wCompare').innerHTML=hasPayroll()?line('Percepciones originales',record.gross)+line('ISR original retenido',record.isr==null?'Sin dato':record.isr)+line('Pago en efectivo original',record.cash)+(same?line('ISR calculado antes del bono adicional',r.withExtraISR)+line('Microsip menos cálculo antes del bono',rr(record.isr-r.withExtraISR),Math.abs(record.isr-r.withExtraISR)>.01?'bad':'good'):line('Comparación directa','Selecciona base importada')):'<p class="hint">Selecciona un empleado del Excel para ver su ISR real.</p>';
  const warnings=[];
  if(!s.priorKnown)warnings.push('No hay acumulados previos confirmados. El ISR semanal es una estimación; el subsidio o ajuste mensual puede cambiar.');
  if(hasPayroll()&&val('wBaseMode')==='reported'&&record.exempt==null)warnings.push('El reporte solo incluye el gravado/exento global. Verifica los exentos del empleado antes de conciliar.');
  if(s.extraHours>0&&s.eligibleHours===0&&s.extraExemptOverride==='')warnings.push('Se están tratando las horas extras como gravadas. Captura las horas elegibles o el importe exento real si corresponde.');
  if(s.extraAmount!==''&&s.extraHours>0)warnings.push('Se está utilizando el importe de horas extra de Microsip, no el calculado con la tarifa por hora.');
  q('wFiscalWarnings').innerHTML=warnings.map(w=>'<div class="warnbox">'+safe(w)+'</div>').join('');
  q('wSave').disabled=false;q('wToAudit').disabled=false;
 }catch(err){latest=null;q('wGrossBonus').textContent='—';q('wNetGoal').textContent='Datos pendientes';q('wTotals').innerHTML='';q('wExtraResults').innerHTML='';q('wCompare').innerHTML='';q('wFiscalWarnings').innerHTML='<div class="warnbox">'+safe(err.message)+'</div>';q('wSave').disabled=true;q('wToAudit').disabled=true}
}
const reviewKey=()=>[reportDate||'manual',record?.number||val('wNumber').trim()||val('wName').trim(),val('wDate')].join('|');
function saveReview(){
 if(!latest)return;
 if(!record&&!val('wNumber').trim()&&!val('wName').trim()){toast('Captura el nombre o número de empleado.');return}
 const snapshot=Object.fromEntries(fields.map(id=>[id,q(id).type==='checkbox'?checked(id):val(id)]));
 const k=reviewKey();if(store({...state,reviews:{...state.reviews,[k]:snapshot}}))toast('Revisión guardada');
}
function loadReview(){
 const d=state.reviews[reviewKey()];if(!d){toast('No hay una revisión guardada para este empleado y fecha.');return}
 for(const id of fields)if(d[id]!==undefined){if(q(id).type==='checkbox')q(id).checked=!!d[id];else put(id,d[id])}render();toast('Revisión cargada');
}
function toAudit(){
 if(!latest)return;const {s,r}=latest;
 const a=record?accumulated(record.number,s.date).year:null;
 const useYear=!!a&&a.count>0&&a.taxable!==null&&a.datesConfirmed&&a.isrKnown&&a.taxable>=s.priorBase&&confirm('¿Están incluidos TODOS los pagos previos del año para este empleado? Si confirmas, se trasladarán los acumulados de los archivos; aún deberás verificar el subsidio anual y las condiciones del ajuste.');
 const d={...defaults,employee:record?.name||val('wName'),number:record?.number||val('wNumber'),date:s.date,month:String(s.month),zone:s.zone,method:s.method,salary:s.salary,hours:s.hours,worked:s.worked,actualSalary:0,other:r.totalGross,otherEx:r.totalExempt,monthBase:s.priorBase,monthISR:s.priorISR,monthDays:s.monthDays,subEligible:s.subEligible,yearBase:useYear?a.taxable:s.priorBase,yearExempt:useYear?rr(a.gross-a.taxable):0,yearISR:useYear?a.isr:s.priorISR,microsip:hasPayroll()?record.isr??'':'',note:useYear?'Simulación importada con acumulados previos del año según archivos confirmados. Verificar subsidio anual y otros datos.':'Simulación importada: acumulados anuales incompletos; solo se traslada el acumulado previo mensual como mínimo. Completar antes de usar cálculo anual.'};
 selected='';q('savedSelect').value='';set(d);view('calc');toast('Simulación llevada a Auditoría ISR. Completa los acumulados del año.');
}
q('wImport').onclick=q('pImport').onclick=()=>q('wFile').click();q('wFile').onchange=e=>processFile(e.target.files[0]);
q('wReport').onchange=e=>selectReport(e.target.value);q('pReport').onchange=e=>selectReport(e.target.value);q('wEmployee').onchange=e=>selectEmployee(e.target.value);q('pSearch').oninput=renderReport;
q('wViewReports').onclick=()=>view('payroll');q('wSave').onclick=saveReview;q('wLoad').onclick=loadReview;q('wToAudit').onclick=toAudit;
q('wExample').onclick=()=>{put('wEmployee','');selectEmployee('');put('wName','Ejemplo');put('wDaily',349);put('wSalary',2443);put('wBonus',600);put('wBonusMode','net');put('wDate','2026-12-23');q('wSubEligible').checked=false;render()};
q('pBackup').onclick=()=>download('hausbau_nominas_revisiones.json',JSON.stringify(state,null,2),'application/json');
q('pRestore').onclick=()=>q('pBackupFile').click();
q('pBackupFile').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>30*1024*1024)throw Error('Archivo inválido o demasiado grande.');const d=JSON.parse(await f.text());if(!Array.isArray(d.reports)||!d.reviews||typeof d.reviews!=='object'||d.reports.some(r=>!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!r.sums||!Array.isArray(r.employees)||r.employees.some(x=>!x.name||!x.number||!Array.isArray(x.concepts)||!Number.isFinite(x.gross)||!Number.isFinite(x.weekly))))throw Error('Usa un respaldo generado por esta aplicación.');if(!confirm('¿Restaurar este respaldo? Sustituye las nóminas y revisiones del navegador.'))return;if(store({reports:d.reports,reviews:d.reviews,profiles:d.profiles||{}})){selectReport(d.reports[0]?.date||'');toast('Respaldo restaurado')}}catch(err){toast(err.message)}finally{e.target.value=''}};
for(const id of fields){
 q(id).addEventListener('input',()=>{
  if(id==='wDaily'){put('wSalary',rr(num('wDaily')*7))}
  if(id==='wExtraHours'){put('wDoubleHours',Math.min(num('wExtraHours'),9));put('wEligibleHours',Math.min(num('wEligibleHours'),num('wDoubleHours')));put('wExtraActual','');put('wExtraExempt','')}
  if(['wDoubleHours','wHourly','wDailyHours'].includes(id)){put('wExtraActual','');put('wExtraExempt','')}
  if(id==='wDoubleHours')put('wEligibleHours',Math.min(num('wEligibleHours'),num('wDoubleHours')))
  if(id==='wNormalHours')put('wWorked',num('wNormalHours'));
  if(id==='wBaseMode'){applyBaseMode();return}
  render();
 });
}
q('wProfileSave').onclick=saveProfile;q('wUseAccum').onclick=useAccum;
for(const id of ['wHire','wAguinaldo','wPrima','wVacOverride','wSBC'])q(id).oninput=renderIntegration;
q('pSavePayDate').onclick=()=>{const r=getReport(),date=val('pPayDate');if(!r||!date){toast('Selecciona una fecha de pago.');return}const updated={...r,payDate:date,paymentConfirmed:true};if(store({...state,reports:state.reports.map(x=>x.date===r.date?updated:x)})){put('wDate',date);renderReport();render();toast('Fecha fiscal confirmada')}};
q('pStaffTemplate').onclick=()=>{const cols=['numero','nombre','fecha_alta','aguinaldo_dias','prima_vacacional_pct','vacaciones_manual','sbc','horas_semana','horas_dia'];const rows=allEmployees().map(e=>{const p=employeeProfile(e.number,state.profiles[e.number]);return [e.number,e.name,p.hire||'',p.aguinaldo??15,p.prima??25,p.vacationOverride??'',p.sbc??'',p.normalHours??48,p.dailyHours??8]});download('catalogo_hausbau_fechas_alta.csv','\uFEFF'+[cols,...rows].map(row=>row.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8')};
q('pStaffImport').onclick=()=>q('pStaffFile').click();q('pStaffFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const rows=parseCsv(await file.text()),header=rows.shift().map(x=>x.trim().toLowerCase());if(!header.includes('numero')||!header.includes('fecha_alta'))throw Error('Utiliza el catálogo CSV exportado por la aplicación.');const next={...state.profiles};let count=0,errors=0;for(const row of rows){const d=Object.fromEntries(header.map((k,i)=>[k,row[i]??'']));if(!d.fecha_alta.trim())continue;let date=d.fecha_alta.trim();const m=date.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(m)date=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date+'T12:00:00Z').toISOString().slice(0,10)!==date||!allEmployees().some(x=>x.number===d.numero.trim())){errors++;continue}const id=d.numero.trim(),p=next[id]||{};const defaults=employeeProfile(id,p);next[id]={...p,hire:date,aguinaldo:d.aguinaldo_dias?.trim()?Math.max(15,Number(d.aguinaldo_dias)||15):defaults.aguinaldo??15,prima:d.prima_vacacional_pct?.trim()?Math.max(25,Number(d.prima_vacacional_pct)||25):defaults.prima??25,vacationOverride:'vacaciones_manual'in d?d.vacaciones_manual:defaults.vacationOverride??'',sbc:'sbc'in d?d.sbc:defaults.sbc??'',normalHours:Number(d.horas_semana)||defaults.normalHours||48,dailyHours:Number(d.horas_dia)||defaults.dailyHours||8};count++}if(store({...state,profiles:next})){setProfile();render();renderReport();toast(count+' fechas importadas'+(errors?' · '+errors+' filas inválidas':''))}}catch(err){toast(err.message)}finally{e.target.value=''}};
refreshSelects();selectEmployee('');if(reportDate)put('wDate',getReport()?.payDate||reportDate);render();view('weekly');
})();
