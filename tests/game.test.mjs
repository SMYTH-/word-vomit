import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
process.env.DATA_DIR=mkdtempSync(join(tmpdir(),'wv-v3-'));
const {POST,generateHand}=await import('../server/game.ts');const {deck}=await import('../server/prompts.ts');
async function game(twist,format='party',custom=[],options={}){
 const ids=Array.from({length:3},()=>crypto.randomUUID());let code='';
 async function act(action,i=0,extra={},ok=true){const response=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Dom','Alex','Sam'][i],code,...extra})}));const g=await response.json();if(ok)assert.equal(response.status,200,JSON.stringify(g));else assert.notEqual(response.status,200);return g}
 let g=await act('create',0,{seconds:60,total:5,twists:[twist],format,custom,...options});code=g.code;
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
test('sabotage: optional assigned words, −3 penalty and vote',async()=>{
 let {act,g}=await game('sabotage');g=await act('begin');assert.equal(g.phase,'sabotage');
 let v=await Promise.all([0,1,2].map(i=>act('state',i)));
 for(let i=0;i<3;i++)g=await act('sabotage',i,{round:1,index:v[i].sabotage.options[0].index});
 assert.equal(g.phase,'write');v=await Promise.all([0,1,2].map(i=>act('state',i)));assert.ok(v.every(x=>x.forced));
 for(let i=0;i<3;i++)g=await act('submit',i,{round:1,words:[i===1?v[i].forced.index:(v[i].forced.index+1)%v[i].hand.length]});
 for(let i=0;i<3;i++){const own=(await act('state',i)).answers.find(a=>a.own);assert.equal(own.text.split(' ').includes(v[i].forced.word),i===1);}
 const slots=await Promise.all([0,1,2].map(async i=>(await act('state',i)).answers.find(a=>a.own).id));
 await act('vote',0,{round:1,target:slots[1]});await act('vote',1,{round:1,target:slots[0]});g=await act('vote',2,{round:1,target:slots[0]});
 assert.equal(g.phase,'result');assert.deepEqual(g.players.map(p=>p.score),[1,1,-3]);assert.equal(g.answers.find(a=>a.name==='Dom').award.total,1);assert.equal(g.answers.find(a=>a.name==='Dom').award.penalty,3);assert.equal(g.answers.find(a=>a.name==='Alex').award.penalty,0);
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
  assert.equal(g.phase,'vote');await act('rate',0,{round:1,rating:4});g=await act('rate',1,{round:1,rating:4});assert.equal(g.phase,'result');assert.equal(g.winners.length,2);assert.ok(g.answers.every(a=>a.award.total===(twist==='mystery'?8:3)));
  if(twist==='mystery'){
   await act('next');await act('begin');await act('draft',0,{round:2,seq:1,words:[0]});
   const now=Date.now;Date.now=()=>now()+61000;
   try{g=await act('state');assert.equal(g.phase,'vote');assert.equal(g.answers.length,1);assert.equal(g.canVote,false);assert.equal((await act('state',1)).canVote,true);g=await act('rate',1,{round:2,rating:3});assert.equal(g.phase,'result');assert.equal(g.answers[0].award.rating,3)}finally{Date.now=now}
   await act('next');await act('begin');await act('submit',0,{round:3,words:[0]});await act('submit',1,{round:3,words:[0]});await act('rate',0,{round:3,rating:5});
   Date.now=()=>now()+41000;try{g=await act('state');assert.equal(g.phase,'result');assert.equal(g.answers.find(a=>a.name==='Alex').award.rating,5);assert.equal(g.answers.find(a=>a.name==='Dom').award.rating,0)}finally{Date.now=now}
  }
 }
});

test('host skips only the displayed prompt, keeping round, hands, twist and scores',async()=>{
 let {act,g}=await game('classic','party',['Custom prompt one','Custom prompt two']);
 const original=g.prompt.text,hand=g.hand;
 await act('skip',1,{round:1,prompt:original},false);
 g=await act('skip',0,{round:1,prompt:original});
 assert.notEqual(g.prompt.text,original);assert.equal(g.round,1);assert.equal(g.twist,'classic');assert.deepEqual(g.hand,hand);assert.ok(g.players.every(p=>p.score===0));
 await act('skip',0,{round:1,prompt:original},false);
 await act('begin');
 await act('skip',0,{round:1,prompt:g.prompt.text},false);
});
test('Last Player mode stays untimed until only one writer remains; timed mode still starts immediately', async()=>{
 for(const timerMode of ['last','all']){
  const {act}=await game('classic','party',[],{timerMode});const initial=await act('begin');
  assert.equal(initial.lastCountdown,false);
  if(timerMode==='last'){
   assert.equal(initial.ends,0);
   const now=Date.now;const future=now()+180000;
   Date.now=()=>future;
   try{
    let g=await act('state');assert.equal(g.phase,'write');assert.equal(g.ends,0);
    g=await act('submit',0,{round:1,words:[0]});assert.equal(g.ends,0);
    g=await act('submit',1,{round:1,words:[0]});assert.equal(g.lastCountdown,true);assert.equal(g.ends,future+10000);
    const deadline=g.ends;assert.equal((await act('state',2)).ends,deadline);
    await act('draft',2,{round:1,seq:1,words:[0,-1]});
    Date.now=()=>deadline+1;g=await act('state',2);assert.equal(g.phase,'vote');assert.ok(g.answers.find(a=>a.own).text.endsWith('.'));
   }finally{Date.now=now}
  }else{
   assert.ok(initial.ends-Date.now()>58000);
   let g=await act('submit',0,{round:1,words:[0]});assert.equal(g.ends,initial.ends);
   g=await act('submit',1,{round:1,words:[0]});assert.equal(g.lastCountdown,false);assert.equal(g.ends,initial.ends);
   g=await act('submit',2,{round:1,words:[0]});assert.equal(g.phase,'vote');
  }
 }
});
test('Last Player starts after the first duel writer (not the spectators)',async()=>{
 const {act,views}=await game('classic','duel',[],{timerMode:'last'});const initial=await act('begin');
 assert.equal(initial.ends,0);
 const writer=views.findIndex(v=>v.active);const g=await act('submit',writer,{round:1,words:[0]});assert.equal(g.lastCountdown,true);assert.ok(g.ends-Date.now()<=10000&&g.ends-Date.now()>9000);
 const other=views.findIndex((v,i)=>v.active&&i!==writer);assert.equal((await act('submit',other,{round:1,words:[0]})).phase,'vote');
});
test('punctuation is reusable, free, validated, and retained on draft and reveal',async()=>{
 const {act,g}=await game('classic');await act('begin');
 const tiles=[0,-2,1,-3,-3,2,3,4,5,6,7,8,9,-1];
 const expected=g.hand[0]+', '+g.hand[1]+'!! '+g.hand.slice(2,10).join(' ')+'.';
 await act('submit',0,{round:1,words:[-1,-2]},false);
 await act('submit',0,{round:1,words:[0,-8]},false);
 await act('submit',0,{round:1,words:[0,0,-1]},false);
 await act('submit',0,{round:1,words:[...tiles,10]},false);
 await act('submit',0,{round:1,words:[0,...Array(13).fill(-1)]},false);
 await act('draft',0,{round:1,seq:1,words:tiles});
 assert.deepEqual((await act('state')).draft,tiles);
 const submit=await act('submit',0,{round:1,words:tiles});assert.equal(submit.myAnswer,expected);
 await act('submit',1,{round:1,words:[0]});const voting=await act('submit',2,{round:1,words:[0]});
 assert.ok(voting.answers.some(a=>a.text===expected));
});
test('missing sabotage on timeout with no answer gets the penalty, but is not voted on',async()=>{
 const {act}=await game('sabotage');let g=await act('begin');
 const v=await Promise.all([0,1,2].map(i=>act('state',i)));
 for(let i=0;i<3;i++)g=await act('sabotage',i,{round:1,index:v[i].sabotage.options[0].index});
 const views=await Promise.all([0,1,2].map(i=>act('state',i)));
 await act('submit',0,{round:1,words:[views[0].forced.index]});
 await act('submit',1,{round:1,words:[views[1].forced.index]});
 const now=Date.now,deadline=g.ends;Date.now=()=>deadline+1;try{g=await act('state');assert.equal(g.answers.length,2);const slots=g.answers;const own=slots.find(a=>a.own).id;const other=slots.find(a=>!a.own).id;await act('vote',0,{round:1,target:other});await act('vote',1,{round:1,target:own});g=await act('vote',2,{round:1,target:own});assert.equal(g.phase,'result');assert.equal(g.players[2].score,-3);assert.equal(g.missed[0].award.penalty,3)}finally{Date.now=now}
});

test('180-second timer is enforced by server',async()=>{
 const {act}=await game('classic','party',[],{seconds:180});
 const g=await act('begin');assert.equal(g.seconds,180);assert.ok(g.ends-Date.now()>178000);
});
test('word refresh costs 3, keeps draft and protected words, rejects stale actions, and nets points once',async()=>{
 for(const twist of ['classic','mystery','sabotage']){
  const {act}=await game(twist,'party',[],{seconds:180});
  let g=await act('begin');
  if(twist==='sabotage'){const v=await Promise.all([0,1,2].map(i=>act('state',i)));for(let i=0;i<3;i++)g=await act('sabotage',i,{round:1,index:v[i].sabotage.options[0].index});}
  const old=await act('state');const chosen=[0,-1,1];const special=old.secret?.index??old.forced?.index;
  const protect=new Set([0,1,special]);
  g=await act('refresh',0,{round:1,handRevision:0,seq:2,words:chosen});
  assert.equal(g.handRevision,1);assert.equal(g.spent,3);assert.equal(g.players[0].score,-3);assert.deepEqual(g.draft,chosen);
  assert.equal(g.hand.length,75);assert.equal(new Set(g.hand).size,75);
  for(let i=0;i<75;i++){if(protect.has(i))assert.equal(g.hand[i],old.hand[i]);else assert.ok(!old.hand.includes(g.hand[i]));}
  await act('refresh',0,{round:1,handRevision:0,seq:3,words:chosen},false);
  await act('submit',0,{round:1,handRevision:0,words:[0]},false);
  await act('draft',0,{round:1,handRevision:0,seq:99,words:[5]});
  assert.deepEqual((await act('state')).draft,chosen);
  g=await act('refresh',0,{round:1,handRevision:1,seq:3,words:chosen});
  assert.equal(g.players[0].score,-6);assert.equal(g.spent,6);
  const words=special!==undefined&&!chosen.includes(special)?[...chosen,special]:chosen;
  await act('submit',0,{round:1,handRevision:2,words});
  assert.equal((await act('watch')).players[0].ready,true);
  await act('refresh',0,{round:1,handRevision:2,seq:4,words:chosen},false);
  for(let i=1;i<3;i++)await act('submit',i,{round:1,words:[0]});
  const views=await Promise.all([0,1,2].map(i=>act('state',i)));const ids=views.map(v=>v.answers.find(a=>a.own).id);
  await act('vote',0,{round:1,target:ids[1]});await act('vote',1,{round:1,target:ids[0]});g=await act('vote',2,{round:1,target:ids[0]});
  const award=g.answers.find(a=>a.name==='Dom').award;
  assert.equal(award.spent,6);assert.equal(award.total,twist==='mystery'?0:-2);assert.equal(g.players[0].score,award.total);
  g=await act('next');assert.equal(g.spent,0);assert.equal(g.handRevision,0);
 }
});
test('refresh spending is recorded even if a player does not submit an answer',async()=>{
 const {act}=await game('classic');let g=await act('begin');
 g=await act('refresh',0,{round:1,handRevision:0,seq:1,words:[]});
 await act('submit',1,{round:1,words:[0]});await act('submit',2,{round:1,words:[0]});
 const now=Date.now,deadline=g.ends;Date.now=()=>deadline+1;
 try{g=await act('state');const ids=g.answers.map(a=>a.id);await act('vote',0,{round:1,target:ids[0]});const v1=await act('state',1);await act('vote',1,{round:1,target:v1.answers.find(a=>!a.own).id});const v2=await act('state',2);g=await act('vote',2,{round:1,target:v2.answers.find(a=>!a.own).id});assert.equal(g.missed[0].award.spent,3);assert.equal(g.players[0].score,-3)}finally{Date.now=now}
});

test('new join marker is only returned for a newly added player',async()=>{
 const ids=[crypto.randomUUID(),crypto.randomUUID()];let code='';
 async function act(action,i,extra={}){const r=await POST(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({action,id:ids[i],name:['Host','Guest'][i],code,...extra})}));assert.equal(r.status,200);return r.json()}
 const host=await act('create',0,{format:'pair'});code=host.code;
 assert.equal((await act('join',1)).joined,true);
 assert.equal((await act('join',1)).joined,undefined);
 assert.equal((await act('state',1)).joined,undefined);
});
