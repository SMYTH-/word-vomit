import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newPractice,practicePrompt,startPractice,choosePracticeSabotage,refreshPractice,submitPractice,tickPractice,votePractice} from '../shared/practice.ts';
import {deck} from '../server/prompts.ts';
const now=100000;
test('practice uses current deck and 75 unique tiles, all three types and four timers',()=>{
 for(const twist of ['classic','sabotage','mystery'])for(const seconds of [45,60,90,180]){
  let g=newPractice(twist,'all',seconds);
  assert.ok(deck.some(p=>p.text===g.prompt.text));assert.equal(g.hand.length,75);assert.equal(new Set(g.hand).size,75);
  assert.notEqual(practicePrompt(g.prompt.text).text,g.prompt.text);
  g=startPractice(g,now);if(twist==='sabotage'){assert.equal(g.phase,'sabotage');g=choosePracticeSabotage(g,g.sabotage.options[0].index,now);assert.equal(g.hand[g.forced.index],g.forced.word)}
  assert.equal(g.ends,now+seconds*1000);assert.equal(g.phase,'write');
 }
});
test('simulated lock-in and Last Player countdown',()=>{
 let g=startPractice(newPractice('classic','last'),now);
 assert.equal(g.ends,0);g=tickPractice(g,[0],now+12000);assert.equal(g.players.filter(p=>p.ready).length,1);
 g=tickPractice(g,[0],now+20000);assert.equal(g.players.filter(p=>p.ready).length,2);assert.equal(g.ends,now+30000);assert.equal(g.lastCountdown,true);
 g=tickPractice(g,[0],now+30000);assert.equal(g.phase,'vote');assert.equal(g.answers.length,3);assert.equal(g.answers.find(a=>a.own).text,g.hand[0]);
});
test('early lock-in waits for opponents and punctuation survives',()=>{
 let g=startPractice(newPractice('classic'),now);
 g=submitPractice(g,[0,-3],now+100);assert.equal(g.phase,'write');assert.equal(g.myAnswer,g.hand[0]+'!');
 g=tickPractice(g,[0,-3],now+1600);assert.equal(g.players.filter(p=>p.ready).length,2);
 g=tickPractice(g,[0,-3],now+3600);assert.equal(g.phase,'vote');assert.equal(g.answers.find(a=>a.own).text,g.hand[0]+'!');
});
test('refresh preserves selected and special words, spends points, and bonus is calculated once',()=>{
 let g=startPractice(newPractice('mystery'),now);const i=g.secret.index,j=(i+1)%75,old=g.hand;
 g=refreshPractice(g,[j,-1]);assert.equal(g.hand[i],old[i]);assert.equal(g.hand[j],old[j]);assert.equal(g.spent,3);assert.equal(g.players[0].score,-3);
 for(let k=0;k<75;k++)if(k!==i&&k!==j)assert.ok(!old.includes(g.hand[k]));
 g=submitPractice(g,[i,j,-1],now+1);g=tickPractice(g,[i,j,-1],now+3600);
 g=votePractice(g,[i,j,-1],g.answers.find(a=>!a.own).id);
 const a=g.answers.find(a=>a.own);assert.equal(a.award.bonus,2);assert.equal(a.award.spent,3);assert.equal(a.award.total,g.players[0].score);assert.equal(g.answers.reduce((sum,a)=>sum+a.award.votes,0),3);
});
test('sabotage is optional with a three point penalty; timeout with no answer also penalised',()=>{
 let g=startPractice(newPractice('sabotage'),now);g=choosePracticeSabotage(g,g.sabotage.options[0].index,now);
 const i=(g.forced.index+1)%75;g=submitPractice(g,[i],now+1);g=tickPractice(g,[i],now+3600);g=votePractice(g,[i],g.answers.find(a=>!a.own).id);assert.equal(g.answers.find(a=>a.own).award.penalty,3);
 g=startPractice(newPractice('sabotage'),now);g=tickPractice(g,[],now+20000);g=tickPractice(g,[],now+80000);assert.equal(g.phase,'vote');g=votePractice(g,[],g.answers[0].id);assert.equal(g.missed[0].award.penalty,3);assert.equal(g.players[0].score,-3);
});
