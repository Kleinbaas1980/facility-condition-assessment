export type ReportDetailOptions={opex:boolean;capex:boolean;review:boolean;boq:boolean};
export const summaryReportDetails:ReportDetailOptions={opex:false,capex:false,review:false,boq:false};
export const fullReportDetails:ReportDetailOptions={opex:true,capex:true,review:true,boq:true};
export function categoryDetailKey(category:string):'opex'|'capex'|'review'{return category==='Opex'?'opex':category==='Capex'?'capex':'review';}
