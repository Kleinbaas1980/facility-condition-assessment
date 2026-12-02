import type {ReactNode} from 'react';
import styles from './report-breakdown.module.css';
export default function ReportBreakdown({title,open,onChange,children}:{title:string;open:boolean;onChange:(open:boolean)=>void;children:ReactNode}){
 return <details className={styles.disclosure} open={open} onToggle={e=>{if(e.currentTarget.open!==open)onChange(e.currentTarget.open);}}><summary><strong>{title}</strong><span>{open?'Included in print / PDF · click to minimise':'Excluded from print / PDF · click to expand'}</span></summary><div className={styles.body}>{open&&children}</div></details>;
}
