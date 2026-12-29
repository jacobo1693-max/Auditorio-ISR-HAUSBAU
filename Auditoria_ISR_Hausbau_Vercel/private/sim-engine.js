/* ISR scenario calculations. The tax engine remains the existing 2026 engine. */
(function(root){
const computeTax=typeof module!=='undefined'&&module.exports?require('./tax.js').compute:compute;
const cents=value=>Math.round(Number(value)*100);
const round=value=>cents(value)/100;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function taxFor(s,gross,exempt){
 const r=computeTax({actualSalary:0,salary:0,hours:48,worked:48,attendance:'manual',attendanceAmount:0,other:round(gross),otherEx:round(exempt),month:s.month,monthBase:s.priorBase||0,monthISR:s.priorISR||0,monthDays:s.monthDays,subEligible:s.subEligible,method:s.method,zone:s.zone});
 return {isr:r.chosen,base:r.base,weekly:r.weekNet,monthly:r.monthDiff,subsidy:s.method==='weekly'?r.weeklySub:r.monthlySub};
}
function grossUp(s,baseGross,baseExempt,desired){
 const goal=cents(desired);if(goal<0)throw Error('El bono neto debe ser positivo.');
 const start=taxFor(s,baseGross,baseExempt).isr;
 const result=n=>{const gross=n/100,irs=taxFor(s,round(baseGross+gross),baseExempt).isr,increment=cents(irs-start);return {gross,isr:increment/100,net:(n-increment)/100,totalISR:irs}};
 if(goal===0)return result(0);
 // At the subsidy eligibility cutoff take each segment separately; crossing
 // it can cause a downward jump in after-ISR pay. Search in whole cents.
 const taxable=cents(baseGross-baseExempt),prior=cents(s.priorBase||0);
 const breakpoints=s.subEligible?[1149266-prior-taxable+1,...(s.method==='weekly'?[Math.floor(1149266*7/30.4)-taxable+1]:[])].filter(x=>x>0):[];
 let cap=Math.ceil(goal*2.2+150000);
 for(let tries=0;tries<5;tries++,cap*=2){
  const edges=[0,...new Set(breakpoints.filter(x=>x<cap).sort((a,b)=>a-b)),cap+1];
  for(let i=0;i<edges.length-1;i++){
   let lo=edges[i],hi=edges[i+1]-1;if(cents(result(hi).net)<goal)continue;
   while(lo<hi){const mid=(lo+hi)>>1;if(cents(result(mid).net)>=goal)hi=mid;else lo=mid+1}
   let winner=lo;for(let test=Math.max(edges[i],lo-5);test<lo;test++){if(cents(result(test).net)>=goal){winner=test;break}}
   return result(winner);
  }
 }
 throw Error('No se pudo determinar un bono bruto dentro del rango admitido.');
}
function simulate(s){
 const gross=round(s.baseGross),exempt=round(s.baseExempt),hours=Number(s.extraHours),double=Math.min(hours,Number(s.doubleHours)),triple=hours-double;
 const rate=Number(s.hourly),calculatedExtra=round(round(double*rate*2)+round(triple*rate*3)),grossExtra=s.extraAmount===''||s.extraAmount==null?calculatedExtra:round(s.extraAmount);
 const eligible=clamp(Number(s.eligibleHours)||0,0,Math.min(double,9));
 const uma=s.month===1?113.14:117.31;
 const eligiblePay=round(calculatedExtra>0?grossExtra*(eligible*rate*2/calculatedExtra):0);
 const extraExempt=round(s.minimumWorker?eligiblePay:Math.min(eligiblePay*.5,5*uma));
 const totalExtraExempt=Math.min(grossExtra,s.extraExemptOverride===''||s.extraExemptOverride==null?extraExempt:round(s.extraExemptOverride));
 const base=taxFor(s,gross,exempt);
 const withExtra=taxFor(s,round(gross+grossExtra),round(exempt+totalExtraExempt));
 const overtimeISR=round(withExtra.isr-base.isr);
 const bonus=s.bonusMode==='gross'?(()=>{const amount=round(s.bonus),after=taxFor(s,round(gross+grossExtra+amount),round(exempt+totalExtraExempt));const difference=round(after.isr-withExtra.isr);return {gross:amount,isr:difference,net:round(amount-difference),totalISR:after.isr}})():grossUp(s,round(gross+grossExtra),round(exempt+totalExtraExempt),s.bonus);
 const totalGross=round(gross+grossExtra+bonus.gross),totalExempt=round(exempt+totalExtraExempt),after=taxFor(s,totalGross,totalExempt);
 return {baseGross:gross,baseExempt:exempt,baseISR:base.isr,baseNet:round(gross-base.isr),hourly:rate,double,triple,grossExtra,extraExempt:totalExtraExempt,extraISR:overtimeISR,extraNet:round(grossExtra-overtimeISR),bonus,withExtraISR:withExtra.isr,totalGross,totalExempt,totalTaxable:round(totalGross-totalExempt),totalISR:after.isr,totalNetISR:round(totalGross-after.isr),increaseNet:round(totalGross-after.isr-(gross-base.isr)),subsidy:after.subsidy};
}
root.ISRSim={simulate,grossUp,taxFor,round};if(typeof module!=='undefined')module.exports=root.ISRSim;
})(globalThis);
