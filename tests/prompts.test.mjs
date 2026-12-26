import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {promptGroups,deck} from '../server/prompts.ts';
import {deck as archivedDeck} from '../backups/prompts-before-review-2026-12-26.ts';
import {punctuation,validAnswer,answerText,wordCount} from '../shared/tiles.ts';

const fixture = name => JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const hands=fixture('prompt-review-hands.json');
const examples=fixture('prompt-review-answers.json');
const alternates=fixture('prompt-review-sell-alternates.json');

// Samples were written after review using actual 75-tile hands captured from generateHand.
// These check tile feasibility and formatting, not humour or real-player timing.
function verifyExample(prompt,hand,example){
 const tokens=example.match(/[^\s.,!?:;]+|[.,!?:;]/g)??[];
 const tiles=tokens.map(token=>punctuation.includes(token)?-punctuation.indexOf(token)-1:hand.findIndex(w=>w.toLowerCase()===token.toLowerCase()));
 // findIndex returns -1 on a missing word, which is also a punctuation ID. Check explicitly.
 for(const t of tokens)assert.ok(punctuation.includes(t)||hand.some(w=>w.toLowerCase()===t.toLowerCase()),prompt+' | undealt word: '+t);
 assert.ok(validAnswer(tiles,hand,true),prompt+' | '+example);
 assert.equal(answerText(hand,tiles).toLowerCase(),example.toLowerCase());
 assert.ok(wordCount(tiles)<=10);
}
test('reviewed deck retains 200 distinct prompts and backup; scenarios are readable',()=>{
 assert.equal(archivedDeck.length,200);assert.equal(deck.length,200);
 assert.equal(new Set(deck.map(p=>p.text.toLowerCase())).size,200);
 assert.equal(deck.filter(p=>p.category==='Double meanings').length,50);
 for(const p of deck){assert.ok(p.text.length<=130,p.text);assert.ok(p.text.length>=12,p.text)}
 for(const h of hands){assert.equal(h.length,75);assert.equal(new Set(h.map(w=>w.toLowerCase())).size,75)}
 assert.ok(!deck.some(p=>p.text.includes('profile written by a very confident potato')));
});
test('each reviewed prompt has a legal sample answer using one captured hand',()=>{
 let count=0;
 Object.entries(promptGroups).forEach(([category,prompts],i)=>{
  assert.equal(examples[category].length,prompts.length);
  prompts.forEach((prompt,j)=>{verifyExample(prompt,hands[i],examples[category][j]);count++})
 });
 assert.equal(count,200);
});
test('all 20 Sell it prompts and 4 cheeky slogans work with a second independent hand',()=>{
 assert.equal(alternates['Sell it'].length,promptGroups['Sell it'].length);
 promptGroups['Sell it'].forEach((prompt,i)=>verifyExample(prompt,hands[7],alternates['Sell it'][i]));
 const doubleSlogans=promptGroups['Double meanings'].map((prompt,i)=>({prompt,i})).filter(x=>/slogan/i.test(x.prompt));
 assert.equal(Object.keys(alternates['Double meanings']).length,doubleSlogans.length);
 for(const {prompt,i} of doubleSlogans)verifyExample(prompt,hands[6],alternates['Double meanings'][String(i+1)]);
});
