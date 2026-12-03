import {itemAmount,type CostedCapture} from './costing';
export type MaintenanceItem=CostedCapture&{id?:string;area?:string;element?:string;component?:string;discipline?:string;measuredScope?:string;comment?:string;extentUnit?:string;workType?:string;maintenanceWork?:string;priority?:string};
export type PlanPricing={pg:number;fees:number;contingency:number;vat:number};
export type PlanLine={label:string;years:number[];total:number;unscheduled:number;strong?:boolean};
export type PlanDetail={index:number;item:MaintenanceItem;category:ReturnType<typeof budgetCategory>;baseAmount:number|null;baseYears:number[];years:number[];total:number;unscheduled:number;reason:string};
export const escalationFactors=[1,1.07,1.07**2,1.07**3];
export const planNotes=[
 'Year 1 covers months 0–12 at current prices; Year 2 covers months 12–24 at +7%; Year 3 covers months 24–36 at +14.49%; Year 4 covers months 36–48 at +22.50%. Escalation compounds at 7% annually.',
 'P1/P2: Year 1. P3: Year 2. P4: Year 3 (24–36 months). Year 4 is retained as a forward-planning column; captured P4 work is not deferred beyond month 36. Items with no recognised priority remain unscheduled at current prices.',
 'Planning classification: repair, routine maintenance and preventative maintenance are Opex; replacement, new installation and Upgrade work are Capex. Refurbishment, compliance-only and unclear scope require QS/client classification.',
 'Each captured work item is budgeted once. Contingency is held unscheduled at current prices, with VAT. Recurring services and uncaptured work are not assumed. QS review is required.'
];
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
const normal=(v:string|undefined)=>(v||'').trim().toLowerCase();
export function budgetCategory(item:MaintenanceItem):'Opex'|'Capex'|'Review classification'{
 if(normal(item.maintenanceWork)==='new installation')return 'Capex';
 if(normal(item.workType)==='upgrade')return 'Capex';
 if(normal(item.workType)==='compliance')return 'Review classification';
 if(normal(item.maintenanceWork)==='replacement')return 'Capex';
 if(['repair','routine maintenance','preventative maintenance'].includes(normal(item.maintenanceWork)))return 'Opex';
 return 'Review classification';
}
export function maintenancePlan(items:MaintenanceItem[],pricing:Partial<PlanPricing>={}){
 const buckets=new Map<string,number[]>(['Opex','Capex','Review classification'].map(name=>[name,[0,0,0,0,0]]));
 let unpriced=0,unscheduledItems=0,reviewItems=0;
 for(const item of items){
  const category=budgetCategory(item),amount=itemAmount(item);
  if(category==='Review classification')reviewItems++;
  const priority=normal(item.priority),year=priority==='p1'||priority==='p2'?0:priority==='p3'?1:priority==='p4'?2:4;
  if(year===4)unscheduledItems++;
  if(amount===null){unpriced++;continue;}
  buckets.get(category)![year]+=amount;
 }
 const rows:PlanLine[]=[...buckets].map(([label,values])=>{
  const years=values.slice(0,4).map((v,i)=>round(v*escalationFactors[i]));
  return {label,years,total:round(years.reduce((s,v)=>s+v,0)),unscheduled:round(values[4])};
 });
 // Reconcile item allocations to the category totals, including cent rounding.
 const details:PlanDetail[]=items.map((item,index)=>{
  const baseAmount=itemAmount(item),baseYears=[0,0,0,0],priority=normal(item.priority);
  let unscheduled=0;
  if(baseAmount!==null){
   if(priority==='p1'||priority==='p2')baseYears[0]=baseAmount;
   else if(priority==='p3')baseYears[1]=baseAmount;
   else if(priority==='p4')baseYears[2]=baseAmount;
   else unscheduled=baseAmount;
  }
  const category=budgetCategory(item);
  const reason=normal(item.maintenanceWork)==='new installation'?'New installation':normal(item.workType)==='upgrade'?'Upgrade work':normal(item.workType)==='compliance'?'Compliance scope — QS classification required':item.maintenanceWork?.trim()||'Work not classified';
  return {index,item,category,baseAmount,baseYears,years:[0,0,0,0],total:0,unscheduled,reason};
 });
 for(const category of rows){
  const entries=details.filter(d=>d.category===category.label&&d.baseAmount!==null);
  for(let year=0;year<4;year++){
   const allocations=entries.map(detail=>{const raw=detail.baseYears[year]*escalationFactors[year]*100;const cents=Math.floor(raw+1e-8);return {detail,cents,remainder:raw-cents};});
   let remaining=Math.round(category.years[year]*100)-allocations.reduce((sum,a)=>sum+a.cents,0);
   allocations.sort((a,b)=>b.remainder-a.remainder||a.detail.index-b.detail.index);
   for(const allocation of allocations){if(remaining>0){allocation.cents++;remaining--;}allocation.detail.years[year]=allocation.cents/100;}
  }
 }
 for(const detail of details)detail.total=round(detail.years.reduce((sum,value)=>sum+value,0));
 const direct=[0,1,2,3,4].map(i=>round(rows.reduce((s,r)=>s+(i===4?r.unscheduled:r.years[i]),0)));
 const pct=(key:keyof PlanPricing)=>{const n=pricing[key];return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100?n:0};
 // Hold contingency at current prices outside the scheduled annual forecast.
 const contingencyReserve=round([...buckets.values()].reduce((sum,values)=>sum+values.reduce((s,n)=>s+n,0),0)*pct('contingency')/100);
 const allowances=direct.map((n,i)=>round(round(n*pct('pg')/100)+round(n*pct('fees')/100)+(i===4?contingencyReserve:0)));
 const vat=direct.map((n,i)=>round((n+allowances[i])*pct('vat')/100));
 const total=direct.map((n,i)=>round(n+allowances[i]+vat[i]));
 for(const [label,values,strong] of [['Total direct works',direct,true],['P&G + fees + contingency',allowances,false],[`VAT (${pct('vat')}%)`,vat,false],['Total maintenance budget',total,true]] as const){
  rows.push({label,years:values.slice(0,4),total:round(values.slice(0,4).reduce((s,v)=>s+v,0)),unscheduled:values[4],strong});
 }
 return {rows,details,unpriced,unscheduledItems,reviewItems,contingencyReserve};
}
