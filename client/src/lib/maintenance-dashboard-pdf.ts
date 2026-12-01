import type {jsPDF} from 'jspdf';
import type {maintenancePlan} from './maintenance-plan';
import {maintenanceDashboard,compactRand} from './maintenance-dashboard-model';
type RGB=[number,number,number];
const ink:RGB=[36,54,68],muted:RGB=[99,116,130],border:RGB=[221,229,235];
const money=(n:number)=>new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(n);
export function drawMaintenanceDashboard(pdf:jsPDF,plan:ReturnType<typeof maintenancePlan>){
 const data=maintenanceDashboard(plan);
 function text(value:string,x:number,y:number,size=9,bold=false,color:RGB=ink,align:'left'|'center'|'right'='left'){
  pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(value,x,y,{align});
 }
 function panel(x:number,y:number,w:number,h:number){pdf.setFillColor(255,255,255);pdf.setDrawColor(...border);pdf.setLineWidth(.25);pdf.roundedRect(x,y,w,h,2,2,'FD');}
 text('MAINTENANCE INVESTMENT OVERVIEW',18,18,8,true,[157,66,22]);
 text('Four-year Opex & Capex dashboard',18,28,20,true);
 text('7% annual compounded escalation | Based on the full captured BOQ',18,34,9,false,muted);
 const cards=[{label:'FOUR-YEAR BUDGET',value:data.budget,note:'Includes allowances and VAT',color:[242,103,34] as RGB,dark:true},{label:'OPEX INVESTMENT',value:data.categories[0].total,note:'Scheduled direct maintenance',color:[30,130,88] as RGB,dark:false},{label:'CAPEX INVESTMENT',value:data.categories[1].total,note:'Scheduled direct capital works',color:[48,104,180] as RGB,dark:false},{label:'UNSCHEDULED FUNDING',value:data.unscheduled,note:'Current prices; outside forecast',color:[203,145,22] as RGB,dark:false}];
 cards.forEach((card,i)=>{
  const x=18+i*66.5;panel(x,41,61.5,29);
  if(card.dark){pdf.setFillColor(...ink);pdf.roundedRect(x,41,61.5,29,2,2,'F');}
  pdf.setFillColor(...card.color);pdf.rect(x+3,41,55.5,1,'F');
  text(card.label,x+4,49,8,true,card.dark?[216,229,238]:muted);
  const value=money(card.value);pdf.setFont('helvetica','bold');pdf.setFontSize(15);const size=Math.min(15,15*53.5/Math.max(1,pdf.getTextWidth(value)));
  text(value,x+4,59,size,true,card.dark?[255,255,255]:ink);
  text(card.note,x+4,66,7.5,false,card.dark?[211,223,231]:muted);
 });
 panel(18,79,166,84);panel(190,79,89,84);
 text('Annual expenditure profile',22,88,11,true);text('Direct works; excludes allowances and VAT',22,94,8,false,muted);
 const plot={x:40,y:105,w:136,h:40};
 for(let i=0;i<=4;i++){
  const y=plot.y+plot.h-i*plot.h/4;pdf.setDrawColor(231,236,240);pdf.setLineWidth(.2);pdf.line(plot.x,y,plot.x+plot.w,y);
  text(data.direct>0?compactRand(data.chartMax*i/4):i===0?'R 0':'',37,y+1,7,false,muted,'right');
 }
 data.years.forEach((year,i)=>{
  const x=plot.x+17+i*34;let height=0;
  for(const segment of year.segments){const h=segment.value/data.chartMax*plot.h;if(h>0){pdf.setFillColor(...segment.rgb as unknown as RGB);pdf.rect(x-6.5,plot.y+plot.h-height-h,13,h,'F');}height+=h;}
  if(year.direct===0){pdf.setDrawColor(153,167,179);pdf.line(x-6.5,145,x+6.5,145);}
  text(compactRand(year.direct),x,plot.y+plot.h-height-3,7.5,true,ink,'center');
  text(year.label,x,152,8.5,true,ink,'center');text(year.escalation,x,158,7.5,false,muted,'center');
 });
 text('Investment mix',195,88,11,true);text('Four-year direct works',195,94,8,false,muted);
 const cx=234.5,cy=114,radius=14;
 pdf.setDrawColor(230,236,241);pdf.setLineWidth(6);pdf.circle(cx,cy,radius,'S');
 let angle=-Math.PI/2;
 for(const category of data.categories){
  const sweep=data.direct?category.total/data.direct*Math.PI*2:0,steps=Math.max(1,Math.ceil(sweep/.025));
  if(sweep>0){
   const points:number[][]=[];
   for(let step=0;step<=steps;step++){const a=angle+sweep*step/steps;points.push([cx+(radius+3)*Math.cos(a),cy+(radius+3)*Math.sin(a)]);}
   for(let step=steps;step>=0;step--){const a=angle+sweep*step/steps;points.push([cx+(radius-3)*Math.cos(a),cy+(radius-3)*Math.sin(a)]);}
   pdf.setFillColor(...category.rgb as unknown as RGB);pdf.path(points.map((c,i)=>({op:i?'l':'m',c})).concat([{op:'h',c:[]}]));pdf.fill();
  }
  angle+=sweep;
 }
 text(compactRand(data.direct),cx,113,9.5,true,ink,'center');text(data.direct?'direct works':'no priced work',cx,119,6.5,false,muted,'center');
 data.categories.forEach((category,i)=>{
  const y=140+i*8;pdf.setFillColor(...category.rgb as unknown as RGB);pdf.roundedRect(195,y-2,2.5,2.5,.5,.5,'F');
  text(category.name==='Review classification'?'Classification review':category.name,200,y,8,false,ink);
  text(data.direct?(100*category.total/data.direct).toFixed(1)+'%':'—',274,y,8,true,ink,'right');
 });
 let legendX=22;
 for(const category of data.categories){pdf.setFillColor(...category.rgb as unknown as RGB);pdf.rect(legendX,169,2.5,2.5,'F');text(category.name,legendX+4,171,8,false,muted);legendX+=category.name==='Review classification'?53:28;}
 pdf.setFillColor(255,245,219);pdf.roundedRect(18,178,261,16,2,2,'F');
 text(`${money(data.categories[2].total)} pending classification`,22,184,8.5,true,[111,76,12]);
 text(`${plan.unpriced} unpriced item(s) excluded | ${plan.unscheduledItems} item(s) need scheduling`,275,184,8,false,[111,76,12],'right');
 text('P1/P2: Year 1 | P3: Year 2 | P4: Year 3 (24–36 months) | Year 4: forward planning. Full financial schedule follows.',22,190,8,false,[111,76,12]);
 pdf.setLineWidth(.2);pdf.setTextColor(...ink);
}
