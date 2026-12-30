const TABLES={
week:[[.01,0,1.92],[194.47,3.71,6.4],[1650.68,96.95,10.88],[2900.88,232.96,16],[3372.12,308.35,17.92],[4037.33,427.56,21.36],[8142.76,1304.45,23.52],[12834.09,2407.86,30],[24502.46,5908.35,32],[32669.92,8521.94,34],[98009.67,30737.49,35]],
month:[[.01,0,1.92],[844.60,16.22,6.4],[7168.52,420.95,10.88],[12598.03,1011.68,16],[14644.65,1339.14,17.92],[17533.65,1856.84,21.36],[35362.84,5665.16,23.52],[55736.69,10457.09,30],[106410.51,25659.23,32],[141880.67,37009.69,34],[425642,133488.54,35]],
year:[[.01,0,1.92],[10135.12,194.59,6.4],[86022.12,5051.37,10.88],[151176.20,12140.13,16],[175735.67,16069.64,17.92],[210403.70,22282.14,21.36],[424353.98,67981.92,23.52],[668840.15,125485.07,30],[1276925.99,307910.81,32],[1702567.98,444116.23,34],[5107703.93,1601862.46,35]]
};
const round=x=>Math.round((x+Number.EPSILON)*100)/100;
const tax=(base,period)=>{base=Math.max(0,round(base));let [lim,fixed,rate]=TABLES[period].filter(r=>base>=r[0]).pop()||[0,0,0];let excess=round(Math.max(0,base-lim));return {base,lim,fixed,rate,excess,variable:round(excess*rate/100),gross:round(fixed+excess*rate/100)}};
function compute(d){
 const num=k=>Math.max(0,Number(d[k])||0), m=Number(d.month)||12, uma=m===1?113.14:117.31, subcap=round(m===1?3439.46*.1559:3566.22*.1502), minimum=d.zone==='border'?440.87:315.04;
 const hours=num('hours'), worked=Math.min(hours,num('worked')), weekly=num('salary'), hourly=hours?weekly/hours:0;
 const salary=round(d.actualSalary!==''&&d.actualSalary!=null?num('actualSalary'):hourly*worked);
 const attendance=round(d.attendance==='auto'?(worked===hours?salary*num('attendanceRate')/100:0):num('attendanceAmount'));
 const overtimeRate=d.hourlyExtra!==''&&d.hourlyExtra!=null?num('hourlyExtra'):hourly;
 const extraDouble=round(overtimeRate*num('double')*2), extraTriple=round(overtimeRate*num('triple')*3), eligible=round(Math.min(num('qualify'),num('double'),9)*overtimeRate*2);
 const minimumWorker=d.minWorker===true;
 const extraExempt=round(minimumWorker?eligible:Math.min(eligible*.5,uma*5));
 const aguinaldo=num('aguinaldo'), aguEx=round(Math.min(aguinaldo,Math.max(0,30*uma-num('aguUsed'))));
 const bonus=num('bonus'), bonusEx=round(d.bonusType==='gratification'?Math.min(bonus,Math.max(0,30*uma-num('aguUsed')-aguEx)):0);
 const prima=num('prima'), primaEx=round(Math.min(prima,Math.max(0,15*uma-num('primaUsed'))));
 const pt=num('ptu'), ptEx=round(Math.min(pt,Math.max(0,15*uma-num('ptuUsed'))));
 const otherEx=Math.min(num('other'),num('otherEx'));
 const lines=[['Sueldo ordinario',salary,0],['Bono de asistencia',attendance,0],['Bono de producción',num('production'),0],['Bono anual / gratificación',bonus,bonusEx],['Horas extras dobles',extraDouble,extraExempt],['Horas extras triples',extraTriple,0],['Aguinaldo',aguinaldo,aguEx],['Prima vacacional',prima,primaEx],['PTU',pt,ptEx],['Otros ingresos (incl. vacaciones pagadas)',num('other'),otherEx]];
 const total=round(lines.reduce((s,l)=>s+l[1],0)), exempt=round(lines.reduce((s,l)=>s+l[2],0)), base=round(total-exempt);
 const monthBase=round(num('monthBase')+base), yearBase=round(num('yearBase')+base);
 const isMinimumOnly=d.minOnly===true && minimumWorker && monthBase<=minimum*31 && attendance+num('production')+bonus+extraDouble+extraTriple+aguinaldo+prima+pt+num('other')===0;
 const monthlySub=d.subEligible!==false&&monthBase>0&&monthBase<=11492.66?round(subcap*Math.min(1,num('monthDays')/30.4)):0;
 const weeklySub=d.subEligible!==false&&base>0&&monthBase<=11492.66&&base<=11492.66*7/30.4?round(subcap*7/30.4):0;
 const w=tax(base,'week'), mo=tax(monthBase,'month'), yr=tax(Math.max(0,yearBase-num('localTax')),'year');
 const monthNet=isMinimumOnly?0:round(Math.max(0,mo.gross-monthlySub)), weekNet=isMinimumOnly?0:round(Math.max(0,w.gross-weeklySub));
 const monthDiff=round(monthNet-(Number(d.monthISR)||0)), chosen=d.method==='weekly'?weekNet:monthDiff;
 const microsip=d.microsip===''||d.microsip==null?null:Number(d.microsip);
 const current=microsip===null?chosen:microsip;
 const yearSub=round(num('yearSub')+monthlySub), yearNet=round(Math.max(0,yr.gross-yearSub));
 const yearWithheld=round((Number(d.yearISR)||0)+current);
 const annualDiff=round(yearNet-yearWithheld), annualBefore=round(yearNet-(Number(d.yearISR)||0));
 const eligibleAnnual=d.fullYear===true && d.declaration!==true && num('otherTaxable')+yearBase+num('yearExempt')+exempt<=400000;
 return {lines,total,exempt,base,monthBase,yearBase,monthlySub,weeklySub,yearSub,weekNet,monthNet,monthDiff,chosen,microsip,comparison:microsip===null?null:round(microsip-chosen),yearNet,annualBefore,annualDiff,yearWithheld,eligibleAnnual,w,mo,yr,salary,attendance,hourly,overtimeRate,extraExempt,subcap,uma,minimum,yearGross:round(yearBase+num('yearExempt')+exempt+num('otherTaxable'))};
}
if(typeof module!=='undefined')module.exports={TABLES,tax,compute};
