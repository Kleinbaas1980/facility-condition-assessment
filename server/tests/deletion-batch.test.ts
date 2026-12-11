import test from 'node:test';
import assert from 'node:assert/strict';
import {batchReviewInput} from '../src/validation/deletion-review.js';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002';
test('batch review rejects empty, duplicate, malformed and excessive selection',()=>{
 for(const ids of [[],[a,a],['not-a-request'],Array.from({length:501},(_,i)=>`10000000-0000-4000-8000-${String(i).padStart(12,'0')}`)])assert(!batchReviewInput.safeParse({ids,decision:'approved'}).success);
 assert.deepEqual(batchReviewInput.parse({ids:[a,b],decision:'approved'}),{ids:[a,b],decision:'approved',note:''});
});
test('batch keeps successful reviews and reports a concurrently reviewed item without deleting it twice',async t=>{
 Object.assign(process.env,{NODE_ENV:'test',CLIENT_ORIGIN:'http://localhost:3000',DATABASE_URL:'postgresql://test:test@localhost:5432/test',DATABASE_SSL:'false',JWT_ACCESS_SECRET:'a'.repeat(64),JWT_REFRESH_SECRET:'b'.repeat(64),CSRF_SECRET:'c'.repeat(64),BLOB_READ_WRITE_TOKEN:'test-only-not-a-real-token',SMTP_HOST:'localhost',SMTP_USER:'test',SMTP_PASS:'test',SMTP_FROM:'test@example.test'});
 const {pool}=await import('../configs/database.js');
 const {reviewBatch}=await import('../controllers/admin.controller.js');
 const changes:string[]=[];
 t.mock.method(pool,'query',async()=>({rows:[{id:a,target_kind:'project'},{id:b,target_kind:'project'}]}));
 t.mock.method(pool,'connect',async()=>({release(){},async query(sql:string,args?:unknown[]){
  if(sql.includes('SELECT * FROM deletion_requests'))return {rows:[{id:args![0],status:args![0]===a?'pending':'approved',target_kind:'project',project_id:a}]};
  if(sql.includes('SELECT role FROM users'))return {rows:[{role:'admin'}]};
  if(sql.includes('SELECT p.*'))return {rows:[{id:a}]};
  changes.push(sql);return {rows:[]};
 }}));
 let response:any;
 await reviewBatch({body:{ids:[a,b],decision:'approved'},auth:{userId:a,role:'admin'}} as any,{json(v:unknown){response=v;}} as any);
 assert.equal(response.results.filter((r:any)=>r.ok).length,1);
 assert.match(response.results.find((r:any)=>!r.ok).error,/already been reviewed/);
 assert.equal(changes.filter(sql=>sql.startsWith('UPDATE projects SET deleted_at')).length,1);
 assert.equal(changes.filter(sql=>sql==='COMMIT').length,1);assert.equal(changes.filter(sql=>sql==='ROLLBACK').length,1);
 assert.equal(changes.filter(sql=>sql.startsWith('INSERT INTO audit_events')).length,1);
 // A role revoked after the route check must still prevent writes in the review transaction.
 changes.length=0;
 t.mock.method(pool,'connect',async()=>({release(){},async query(sql:string){
  if(sql.includes('SELECT * FROM deletion_requests'))return {rows:[{status:'pending',target_kind:'project',project_id:a}]};
  if(sql.includes('SELECT role FROM users'))return {rows:[{role:'assessor'}]};
  changes.push(sql);return {rows:[]};
 }}));
 await reviewBatch({body:{ids:[a],decision:'approved'},auth:{userId:a,role:'admin'}} as any,{json(v:unknown){response=v;}} as any);
 assert.equal(response.results[0].ok,false);assert.match(response.results[0].error,/Admin access required/);
 assert(!changes.some(sql=>sql.startsWith('UPDATE')||sql.startsWith('DELETE')));
});
