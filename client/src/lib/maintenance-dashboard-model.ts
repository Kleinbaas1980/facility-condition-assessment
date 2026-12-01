import type {maintenancePlan} from './maintenance-plan';
export const dashboardCategories=[{name:'Opex',color:'#1e8258',rgb:[30,130,88]},{name:'Capex',color:'#3068b4',rgb:[48,104,180]},{name:'Review classification',color:'#cb9116',rgb:[203,145,22]}] as const;
export function maintenanceDashboard(plan:ReturnType<typeof maintenancePlan>){
 const categories=dashboardCategories.map((c,i)=>({...c,total:plan.rows[i].total,years:plan.rows[i].years}));
 const direct=plan.rows.find(r=>r.label==='Total direct works')!,grand=plan.rows.find(r=>r.label==='Total maintenance budget')!;
 const years=Array.from({length:4},(_,index)=>({label:`Year ${index+1}`,escalation:['Base prices','+7%','+14.49%','+22.50%'][index],direct:direct.years[index],budget:grand.years[index],segments:categories.map(c=>({name:c.name,color:c.color,rgb:c.rgb,value:c.years[index]}))}));
 const max=Math.max(...years.map(y=>y.direct),0),power=max>0?10**Math.floor(Math.log10(max)):1;
 return {categories,years,direct:direct.total,budget:grand.total,unscheduled:grand.unscheduled,chartMax:max>0?Math.ceil(max/power)*power:1};
}
export const compactRand=(n:number)=>'R '+new Intl.NumberFormat('en-ZA',{notation:'compact',maximumFractionDigits:1}).format(n);
