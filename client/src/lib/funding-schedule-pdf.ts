import type {jsPDF} from 'jspdf';
import {planNotes,type maintenancePlan,type PlanLine} from './maintenance-plan';
import {maintenanceRowTheme} from './maintenance-plan-theme';
type RGB=[number,number,number];
const ink:RGB=[36,54,68],muted:RGB=[107,125,140],line:RGB=[225,233,239];
const amount=(n:number)=>new Intl.NumberFormat('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
export function drawFundingSchedule(pdf:jsPDF,plan:ReturnType<typeof maintenancePlan>):number{
 const widths=[62,31.5,31.5,31.5,31.5,41,32],xs=[18];for(const w of widths)xs.push(xs.at(-1)!+w);
 function text(value:string,x:number,y:number,size=9,bold=false,color:RGB=ink,align:'left'|'right'|'center'='left'){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(value,x,y,{align});}
 function fill(x:number,y:number,w:number,h:number,color:RGB){pdf.setFillColor(...color);pdf.rect(x,y,w,h,'F');}
 text('FUNDING ALLOCATION',18,18,8,true,[157,66,22]);text('Four-year funding schedule',18,28,20,true);
 text('All amounts in South African rand (R) | Exact values, rounded to cents',18,35,9,false,muted);
 fill(229,19,50,11,[255,241,232]);text('7% annual escalation',254,26,9,true,[157,66,22],'center');
 let y=42;
 fill(18,y,261,16,[241,245,248]);fill(xs[5],y,widths[5],16,[229,237,243]);
 text('Budget category',22,y+9,9,true);
 const headers=[['Year 1','Current prices'],['Year 2','+7%'],['Year 3','+14.49%'],['Year 4','+22.50%'],['Four-year total','Escalated budget'],['Unscheduled','Current prices']];
 headers.forEach(([label,note],i)=>{const x=xs[i+2]-4;text(label,x,y+6.5,8.5,true,ink,'right');text(note,x,y+12,7.5,false,muted,'right');});
 y+=16;
 function group(label:string){fill(18,y,261,7,[249,251,252]);text(label.toUpperCase(),22,y+4.8,7.5,true,muted);y+=7;}
 function row(value:PlanLine,index:number){
  const grand=index===6,subtotal=index===3,h=grand?13:subtotal?10:9;
  const background:RGB=grand?ink:subtotal?[238,242,245]:[255,255,255];fill(18,y,261,h,background);fill(xs[5],y,widths[5],h,grand?[25,43,57]:[242,246,249]);
  if(grand)fill(18,y,1,h,[242,103,34]);
  if(index<3){const tone=maintenanceRowTheme(value.label);pdf.setFont('helvetica','bold');pdf.setFontSize(8);const w=Math.min(54,pdf.getTextWidth(value.label)+6);fill(22,y+1.8,w,5.8,tone.fill);text(value.label,25,y+5.7,8,true,tone.ink);}
  else text(value.label,22,y+(grand?8:6),8.5,subtotal||grand,grand?[255,255,255]:ink);
  [...value.years,value.total,value.unscheduled].forEach((n,i)=>text(amount(n),xs[i+2]-4,y+(grand?8:6),grand?9.5:9,grand||subtotal||i===4,grand?[255,255,255]:n===0?[148,162,174]:ink,'right'));
  pdf.setDrawColor(...line);pdf.setLineWidth(.2);if(!grand)pdf.line(18,y+h,279,y+h);y+=h;
 }
 group('Work allocation');plan.rows.slice(0,4).forEach(row);group('Project allowances & tax');plan.rows.slice(4,6).forEach((r,i)=>row(r,i+4));y+=3;row(plan.rows[6],6);
 text('Four-year total includes scheduled work, project allowances and VAT.',18,y+6,7.5,false,muted);
 text('Unscheduled includes contingency + VAT; outside forecast.',279,y+6,7.5,false,muted,'right');
 text(`${plan.unpriced} unpriced item(s) excluded | ${plan.reviewItems} item(s) need classification | ${plan.unscheduledItems} item(s) need a priority/year`,18,y+12,7.4,false,muted);
 const labels=['Timing & escalation','Priority allocation','Classification basis','Scope assumptions'];
 for(let column=0;column<2;column++){
  let noteY=y+20;const x=column===0?18:151;
  for(let part=0;part<2;part++){
   const index=column*2+part;text(labels[index].toUpperCase(),x,noteY,7.2,true,muted);noteY+=4;
   pdf.setFont('helvetica','normal');pdf.setFontSize(7.1);pdf.setTextColor(...muted);const lines=pdf.splitTextToSize(planNotes[index],126) as string[];pdf.text(lines,x,noteY,{lineHeightFactor:1.25});noteY+=lines.length*3.1+3;
  }
 }
 pdf.setTextColor(...ink);return 190;
}
