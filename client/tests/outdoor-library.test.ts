import test from 'node:test';
import assert from 'node:assert/strict';
import {standardTemplate} from '../src/lib/project-template';
import {outdoorComponents} from '../src/lib/outdoor-library';
import {budgetCategory} from '../src/lib/maintenance-plan';
import {payloadSchema} from '../../server/src/validation/project';
test('outdoor templates contain only applicable blank checklist rows and pass server validation',()=>{
 for(const kind of ['Billboard','Bus stop'] as const){const t=standardTemplate('Architect',kind);assert.equal(t.captures.length,outdoorComponents.filter(c=>c.appliesTo==='Both'||c.appliesTo===kind).length);assert(t.captures.every(c=>c.unitRate===null&&c.remedialCost===null&&c.ratings.every(n=>n===0)&&c.exists===''));assert(payloadSchema.safeParse(t).success);assert(t.captures.some(c=>c.discipline==='Electrician'));}
 assert(!standardTemplate('Architect','Billboard').captures.some(c=>c.component==='Bench seating'));assert(!standardTemplate('Architect','Bus stop').captures.some(c=>c.component==='Steel monopole / tubular column'));
});
test('new installation is capital work and existing building templates remain unchanged',()=>{assert.equal(budgetCategory({element:'Structure',component:'Column',maintenanceWork:'New installation'}),'Capex');assert.equal(standardTemplate('Electrician').captures.length,0);assert(standardTemplate('Architect').captures.length>0);});
