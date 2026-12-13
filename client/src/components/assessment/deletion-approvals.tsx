"use client";
import {useEffect,useRef,useState} from 'react';
import {adminApi,type DeletionRequest} from '@/api/admin';
import styles from './deletion-approvals.module.css';
export default function DeletionApprovals({onReviewed}:{onReviewed:()=>Promise<void>}){
 const [rows,setRows]=useState<DeletionRequest[]>([]),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[note,setNote]=useState(''),[errors,setErrors]=useState<{id:string;error?:string}[]>([]);
 const selectAll=useRef<HTMLInputElement>(null),working=useRef(false);
 const chosen=rows.filter(r=>selected.includes(r.id)),all=rows.length>0&&chosen.length===rows.length;
 useEffect(()=>{if(selectAll.current)selectAll.current.indeterminate=chosen.length>0&&!all;},[chosen.length,all]);
 async function load(){const fresh=await adminApi.list('pending');setRows(fresh);setSelected(ids=>ids.filter(id=>fresh.some(r=>r.id===id)));}
 async function refresh(){try{await load();}catch(e){setMessage(e instanceof Error?e.message:'Could not load deletion requests.');}}
 useEffect(()=>{void refresh();const tick=()=>{if(!document.hidden&&!working.current)void refresh();};const timer=setInterval(tick,60000);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);};},[]);
 async function review(targets:DeletionRequest[],decision:'approved'|'rejected'){
  if(working.current||!targets.length)return;
  if(decision==='approved'&&!window.confirm(`Confirm deletion of ${targets.length} selected request(s)?\n${targets.slice(0,5).map(r=>`${r.project_name}: ${r.target_name}`).join('\n')}${targets.length>5?'\n…':''}\nContained findings and files may also be removed. This action cannot be undone here.`))return;
  working.current=true;setBusy(true);setMessage('');setErrors([]);
  try{
   const {results}=await adminApi.reviewBatch(targets.map(r=>r.id),decision,note);
   const failed=results.filter(r=>!r.ok),count=results.length-failed.length;
   setErrors(failed);setSelected(failed.map(r=>r.id));
   setMessage(`${count} request(s) ${decision==='approved'?'approved and deleted':'rejected; items kept'}.${failed.length?` ${failed.length} could not be processed; see the details below.`:''}`);
   if(!failed.length)setNote('');
   try{await load();await onReviewed();}catch{setMessage(current=>current+' Review completed, but the list could not refresh. Select Refresh requests.');}
  }catch(e){setMessage(e instanceof Error?e.message:'Could not review deletion requests. Refresh the list before retrying.');}
  finally{working.current=false;setBusy(false);}
 }
 return <section className={`card ${styles.panel}`} aria-label="Admin deletion approvals">
  <div className={styles.heading}><div><div className="eyebrow">Admin approvals</div><h2>Deletion requests · {rows.length} pending</h2></div><button className={styles.secondary} disabled={busy} onClick={()=>void refresh()}>Refresh requests</button></div>
  {message&&<p role="status">{message}</p>}
  {errors.length>0&&<ul role="alert">{errors.map(e=><li key={e.id}>{rows.find(r=>r.id===e.id)?.target_name||'Request'}: {e.error}</li>)}</ul>}
  {rows.length>0?<><div className={styles.bulk}><label className={styles.check}><input ref={selectAll} type="checkbox" checked={all} disabled={busy} onChange={e=>setSelected(e.target.checked?rows.map(r=>r.id):[])}/>Select all pending ({rows.length})</label><span>{chosen.length} selected</span><button className={styles.danger} disabled={busy||!chosen.length} onClick={()=>void review(chosen,'approved')}>{busy?'Processing…':`Confirm deletion of selected (${chosen.length})`}</button><button className={styles.secondary} disabled={busy||!chosen.length} onClick={()=>void review(chosen,'rejected')}>Reject selected</button></div>
   <label className={styles.note}>Review note (optional)<input value={note} maxLength={1000} disabled={busy} onChange={e=>setNote(e.target.value)}/></label>
   {rows.map(row=><div key={row.id} className={styles.row}><label className={styles.check}><input type="checkbox" aria-label={`Select ${row.target_name} in ${row.project_name}`} checked={selected.includes(row.id)} disabled={busy} onChange={e=>setSelected(ids=>e.target.checked?[...ids,row.id]:ids.filter(id=>id!==row.id))}/><span><strong>{row.target_name}</strong><small>{row.project_name} · {row.target_kind} · {row.requester_email}</small>{row.reason&&<small>Reason: {row.reason}</small>}</span></label><div className={styles.actions}><button className={styles.danger} disabled={busy} onClick={()=>void review([row],'approved')}>Confirm deletion</button><button className={styles.secondary} disabled={busy} onClick={()=>void review([row],'rejected')}>Reject</button></div></div>)}
   <p className="muted">Select all applies to the pending requests displayed here (up to 500). Refresh after processing to load any remaining requests.</p>
  </>:<p className="muted">No pending deletion requests.</p>}
 </section>;
}
