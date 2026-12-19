import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'wv-test-'));
const {POST}=await import('../server/game.ts');
test('three players can complete a judge round and retain their tile stash',async()=>{
 const ids=Array.from({length:3},()=>crypto.randomUUID());let code;
 async function act(action,i,extra={}){const res=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Dom','Alex','Sam'][i],code,...extra})}));const g=await res.json();assert.equal(res.status,200,JSON.stringify(g));return g;}
 let g=await act('create',0,{seconds:90});code=g.code;
 await Promise.all([act('join',1),act('join',2)]);
 g=await act('start',0);assert.equal(g.phase,'prompt');assert.equal(g.hand.length,75);const words=g.hand;
 const views=await Promise.all(ids.map((_,i)=>act('state',i)));
 await act('begin',0);
 for(let i=0;i<3;i++)g=await act('submit',i,{round:1,words:[0,1]});
 assert.equal(g.phase,'read');assert.equal(g.answers[0].id,views[2].me);
 for(let i=0;i<3;i++)g=await act('readNext',0);
 assert.equal(g.phase,'spin');
 g=await act('spin',0);let judge=views.findIndex(v=>v.me===g.judge);
 const target=views.find(v=>v.me!==g.judge).me;
 g=await act('pick',judge,{target});assert.equal(g.phase,'result');assert.equal(g.players.find(p=>p.id===target).score,1);
 g=await act('next',0);assert.deepEqual(g.hand.slice(0,73),words.slice(2));assert.equal(g.hand.length,75);
});
