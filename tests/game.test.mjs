import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'wv-v3-'));
const {POST,generateHand}=await import('../server/game.ts');const {deck}=await import('../server/prompts.ts');
async function game(twist,format='party',custom=[]){
 const ids=Array.from({length:3},()=>crypto.randomUUID());let code='';
 async function act(action,i=0,extra={},ok=true){const response=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Dom','Alex','Sam'][i],code,...extra})}));const g=await response.json();if(ok)assert.equal(response.status,200,JSON.stringify(g));else assert.notEqual(response.status,200);return g}
 let g=await act('create',0,{seconds:60,total:5,twists:[twist],format,custom});code=g.code;
 await Promise.all([act('join',1),act('join',2)]);
 g=await act('start');assert.equal(g.phase,'prompt');return {act,g,views:await Promise.all(ids.map((_,i)=>act('state',i)))};
}
test('200 unique original prompts with 50 double meanings',()=>{assert.equal(deck.length,200);assert.equal(new Set(deck.map(p=>p.text)).size,200);assert.equal(deck.filter(p=>p.category==="Double meanings").length,50);});
test('random hands have 75 unique tiles and core grammar',()=>{const hands=Array.from({length:100},generateHand);for(const hand of hands){assert.equal(hand.length,75);assert.equal(new Set(hand).size,75);for(const w of ['I','you','my','the','a','and','is','to','it','not'])assert.ok(hand.includes(w));}assert.notDeepEqual(hands[0],hands[1]);});
test('classic: 75 tiles, autosave, anonymous voting, winner scoring, custom prompts, spectator privacy',async()=>{
 let {act,g,views}=await game('classic','party',['My unique custom prompt']);
 assert.equal(g.prompt.text,'My unique custom prompt');assert.equal(g.hand.length,75);
 await act('begin');await act('draft',0,{round:1,seq:1,words:[0,1,2]});assert.deepEqual((await act('state')).draft,[0,1,2]);
 let tv=await act('watch');assert.equal(tv.hand.length,0);assert.equal(tv.answers.length,0);assert.equal(tv.canVote,false);assert.equal(tv.isHost,false);
 for(let i=0;i<3;i++)g=await act('submit',i,{round:1,words:[0,1]});assert.equal(g.phase,'vote');assert.ok(g.answers.every(a=>!a.name&&a.id.startsWith('slot-')));
 views=await Promise.all([0,1,2].map(i=>act('state',i)));const a=views.map(v=>v.answers.find(a=>a.own).id);
 await act('vote',0,{round:1,target:a[0]},false);
 await act('vote',0,{round:1,target:a[1]});await act('vote',1,{round:1,target:a[0]});g=await act('vote',2,{round:1,target:a[0]});
 assert.equal(g.phase,'result');assert.equal(g.players[0].score,4);assert.equal(g.answers.find(x=>x.name==='Dom').award.total,4);
 g=await act('next');assert.equal(g.round,2);assert.equal(g.phase,'prompt');assert.equal(g.hand.length,75);assert.notEqual(g.prompt.text,'My unique custom prompt');
});
test('sabotage: assign required words, auto insert and vote',async()=>{
 let {act,g}=await game('sabotage');g=await act('begin');assert.equal(g.phase,'sabotage');
 let v=await Promise.all([0,1,2].map(i=>act('state',i)));
 for(let i=0;i<3;i++)g=await act('sabotage',i,{round:1,index:v[i].sabotage.options[0].index});
 assert.equal(g.phase,'write');v=await Promise.all([0,1,2].map(i=>act('state',i)));assert.ok(v.every(x=>x.forced));
 for(let i=0;i<3;i++)g=await act('submit',i,{round:1,words:[(v[i].forced.index+1)%v[i].hand.length]});
 for(let i=0;i<3;i++){const own=(await act('state',i)).answers.find(a=>a.own);assert.ok(own.text.split(' ').includes(v[i].forced.word));}
 const slots=await Promise.all([0,1,2].map(async i=>(await act('state',i)).answers.find(a=>a.own).id));
 await act('vote',0,{round:1,target:slots[1]});await act('vote',1,{round:1,target:slots[0]});g=await act('vote',2,{round:1,target:slots[0]});
 assert.equal(g.phase,'result');assert.deepEqual(g.players.map(p=>p.score),[4,1,0]);assert.equal(g.answers.find(a=>a.name==='Dom').award.total,4);
});
test('mystery: secret hidden from spectators, points awarded',async()=>{
 let {act,g,views}=await game('mystery');assert.ok(views.every(v=>v.secret));assert.equal((await act('watch')).secret,undefined);
 await act('begin');for(let i=0;i<3;i++)g=await act('submit',i,{round:1,words:[views[i].secret.index]});
 views=await Promise.all([0,1,2].map(i=>act('state',i)));const a=views.map(v=>v.answers.find(a=>a.own).id);
 for(let i=0;i<3;i++)g=await act('vote',i,{round:1,target:a[(i+1)%3]});assert.equal(g.phase,'result');assert.ok(g.answers.every(a=>a.award.bonus===2&&a.secret));assert.ok(g.players.every(p=>p.score===5));
});
test('duel rotates writers, non-writers vote',async()=>{
 let {act,g,views}=await game('classic','duel');assert.equal(views.filter(v=>v.active).length,2);
 await act('begin');const out=views.findIndex(v=>!v.active);await act('submit',out,{round:1,words:[0]},false);
 for(let i=0;i<3;i++)if(i!==out)g=await act('submit',i,{round:1,words:[0]});
 assert.equal(g.phase,'vote');await act('vote',(out+1)%3,{round:1,target:g.answers[0].id},false);g=await act('vote',out,{round:1,target:g.answers[0].id});assert.equal(g.phase,'result');
 g=await act('next');assert.equal((await act('state',out)).active,true);
});
test('autosaved drafts become answers when writing timer runs out',async()=>{
 let {act,g}=await game('classic');await act('begin');await act('draft',0,{round:1,seq:1,words:[0,1]});await act('draft',1,{round:1,seq:1,words:[0]});
 const now=Date.now;Date.now=()=>now()+61000;try{g=await act('state');assert.equal(g.phase,'vote');assert.equal(g.answers.length,2)}finally{Date.now=now}
});
test('five rounds lead to the match scoreboard and replay resets scores',async()=>{
 let {act,g}=await game('classic');for(let round=1;round<=5;round++){
 await act('begin');for(let i=0;i<3;i++)g=await act('submit',i,{round,words:[0]});
 const views=await Promise.all([0,1,2].map(i=>act('state',i)));const slots=views.map(v=>v.answers.find(a=>a.own).id);
 for(let i=0;i<3;i++)g=await act('vote',i,{round,target:slots[(i+1)%3]});
 assert.equal(g.phase,'result');g=await act('next');assert.equal(g.phase,round===5?'end':'prompt');
 }
 g=await act('replay');assert.equal(g.phase,'lobby');assert.ok(g.players.every(p=>p.score===0));
});

test('pair mode requires exactly two players, both write and privately rate, then resets ratings',async()=>{
 const ids=Array.from({length:3},()=>crypto.randomUUID());let code='';
 async function act(action,i=0,extra={},ok=true){const response=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Dom','Alex','Sam'][i],code,...extra})}));const g=await response.json();if(ok)assert.equal(response.status,200,JSON.stringify(g));else assert.notEqual(response.status,200);return g}
 let g=await act('create',0,{format:'pair',twists:['classic'],total:5});code=g.code;assert.equal(g.format,'pair');
 await act('start',0,{},false);await act('join',1);await act('join',2,{},false);g=await act('start');assert.equal(g.players.length,2);assert.equal(g.hand.length,75);
 for(let round=1;round<=5;round++){
  await act('begin');await act('submit',0,{round,words:[0,1]});g=await act('submit',1,{round,words:[0,1]});
  assert.equal(g.phase,'vote');assert.equal(g.canVote,true);
  assert.equal(g.myRating,undefined);assert.equal((await act('watch')).canVote,false);
  await act('vote',0,{round,target:'slot-0'},false);await act('rate',0,{round,rating:0},false);await act('rate',0,{round,rating:6},false);await act('rate',0,{round,rating:2.5},false);await act('rate',0,{round:round-1,rating:2},false);
  await act('rate',0,{round,rating:2});await act('rate',0,{round,rating:5},false);
  const other=await act('state',1);assert.equal(other.myRating,undefined);assert.ok(other.answers.every(a=>a.award===undefined));assert.equal((await act('watch')).myRating,undefined);
  g=await act('rate',1,{round,rating:5});assert.equal(g.phase,'result');assert.equal(g.answers.find(a=>a.name==='Dom').award.rating,5);assert.equal(g.answers.find(a=>a.name==='Dom').award.total,7);assert.equal(g.answers.find(a=>a.name==='Alex').award.total,2);assert.equal(g.players[0].score,round*7);assert.equal(g.players[1].score,round*2);
  g=await act('next');assert.equal(g.phase,round===5?'end':'prompt');if(round<5)assert.equal(g.myRating,undefined);
 }
 g=await act('replay');assert.equal(g.phase,'lobby');assert.equal(g.format,'pair');assert.ok(g.players.every(p=>p.score===0));assert.equal(g.myRating,undefined);
});

test('pair sabotage and secret word support ties, rating timeout, and incomplete answers',async()=>{
 for(const twist of ['sabotage','mystery']){
  const ids=[crypto.randomUUID(),crypto.randomUUID()];let code='';
  async function act(action,i=0,extra={}){const res=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Dom','Alex'][i],code,...extra})}));const v=await res.json();assert.equal(res.status,200,JSON.stringify(v));return v}
  let g=await act('create',0,{format:'pair',twists:[twist]});code=g.code;await act('join',1);await act('start');await act('begin');
  if(twist==='sabotage'){const views=await Promise.all([0,1].map(i=>act('state',i)));for(let i=0;i<2;i++)await act('sabotage',i,{round:1,index:views[i].sabotage.options[0].index});}
  const views=await Promise.all([0,1].map(i=>act('state',i)));for(let i=0;i<2;i++)g=await act('submit',i,{round:1,words:[twist==='mystery'?views[i].secret.index:(views[i].forced.index+1)%75]});
  assert.equal(g.phase,'vote');await act('rate',0,{round:1,rating:4});g=await act('rate',1,{round:1,rating:4});assert.equal(g.phase,'result');assert.equal(g.winners.length,2);assert.ok(g.answers.every(a=>a.award.total===(twist==='mystery'?8:6)));
  if(twist==='mystery'){
   await act('next');await act('begin');await act('draft',0,{round:2,seq:1,words:[0]});
   const now=Date.now;Date.now=()=>now()+61000;
   try{g=await act('state');assert.equal(g.phase,'vote');assert.equal(g.answers.length,1);assert.equal(g.canVote,false);assert.equal((await act('state',1)).canVote,true);g=await act('rate',1,{round:2,rating:3});assert.equal(g.phase,'result');assert.equal(g.answers[0].award.rating,3)}finally{Date.now=now}
   await act('next');await act('begin');await act('submit',0,{round:3,words:[0]});await act('submit',1,{round:3,words:[0]});await act('rate',0,{round:3,rating:5});
   Date.now=()=>now()+41000;try{g=await act('state');assert.equal(g.phase,'result');assert.equal(g.answers.find(a=>a.name==='Alex').award.rating,5);assert.equal(g.answers.find(a=>a.name==='Dom').award.rating,0)}finally{Date.now=now}
  }
 }
});
