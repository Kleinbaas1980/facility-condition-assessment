import type {ReportDetailOptions} from '@/lib/report-detail-options';
import FundingSchedule from './funding-schedule';
import MaintenanceDashboard from './maintenance-dashboard';
import MaintenancePlanBreakdown from './maintenance-plan-breakdown';
import {maintenanceRowTheme} from '@/lib/maintenance-plan-theme';
import {maintenancePlan,planNotes,type MaintenanceItem,type PlanPricing} from '@/lib/maintenance-plan';
export default function MaintenancePlanTable({items,pricing,details,onDetailsChange}:{items:MaintenanceItem[];pricing?:Partial<PlanPricing>;details:ReportDetailOptions;onDetailsChange:(details:ReportDetailOptions)=>void}){
 const plan=maintenancePlan(items,pricing);
 return <section className="card report-section maintenance-plan"><h2>Four-year maintenance plan · Opex &amp; Capex</h2><p className="muted">7% annual compounded escalation · Based on the full captured BOQ, independent of report filters.</p><MaintenanceDashboard plan={plan} /><FundingSchedule plan={plan} /><p className="muted">{plan.unpriced} unpriced item(s) excluded from amounts · {plan.reviewItems} item(s) need Opex/Capex classification · {plan.unscheduledItems} item(s) need a priority/year. Unscheduled amounts are excluded from the four-year total.</p><ul className="maintenance-plan-notes">{planNotes.map(note=><li key={note}>{note}</li>)}</ul><p className="muted">Project allowances are added to direct works; VAT applies after allowances. Opex and Capex category rows exclude those additions.</p><MaintenancePlanBreakdown items={items} pricing={pricing} details={details} onDetailsChange={onDetailsChange} /></section>;
}
