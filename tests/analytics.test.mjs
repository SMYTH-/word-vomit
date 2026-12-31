import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const runtime=readFileSync(new URL('../public/analytics-runtime.js',import.meta.url),'utf8');
function run({choice=null,url='https://wordvomit.co.uk/',referrer='',age=0}={}){
 const requests=[],events={},storage={},notices=[];
 if(choice)storage['wv-analytics-consent-v1']=JSON.stringify({choice,at:Date.now()-age});
 let reloads=0,notice;
 const location={...new URL(url),href:url,search:new URL(url).search,hostname:'wordvomit.co.uk',reload:()=>reloads++};
 const window={addEventListener:(name,callback)=>events[name]=callback};
 const document={referrer,cookie:'',getElementById:id=>id==='wv-analytics-notice'?notice:null,
 addEventListener:(name,callback)=>events[name]=callback,
 createElement:tag=>({tag,setAttribute(){},addEventListener(name,fn){this[name]=fn;},remove(){notice=null;}}),
 body:{append:el=>{notice=el;notices.push(el);}},head:{append:el=>requests.push(el)}};
 const localStorage={getItem:key=>storage[key]??null,setItem:(key,value)=>storage[key]=value};
 vm.runInNewContext(runtime,{window,document,location,localStorage,URL,URLSearchParams});
 events.DOMContentLoaded();
 const click=value=>notice.click({target:{closest:()=>({dataset:{choice:value}})}});
 return {requests,window,events,storage,notices,click,reloads:()=>reloads};
}
test('analytics does not request Google without consent; decline persists',()=>{
 const r=run(); assert.equal(r.requests.length,0);assert.equal(r.notices.length,1);
 assert.equal(r.window.dataLayer[0][2].analytics_storage,'denied');
 r.click('no'); assert.equal(r.requests.length,0); assert.equal(JSON.parse(r.storage['wv-analytics-consent-v1']).choice,'no');
 assert.equal(run({choice:'no'}).requests.length,0);
});
test('analytics grant loads exact container once, with advertising denied',()=>{
 const r=run();r.click('yes');assert.equal(r.requests.length,1);
 assert.equal(r.requests[0].src,'https://www.googletagmanager.com/gtm.js?id=GTM-K7DB6G6Q');
 assert.equal(r.window.dataLayer[0][2].ad_storage,'denied');
 assert.equal(r.window.dataLayer[1][2].analytics_storage,'granted');
 assert.equal(r.window.dataLayer.at(-1).event,'gtm.js');
 assert.equal(run({choice:'yes'}).requests.length,1);
});
test('room and TV URLs/referrers, expired choices and withdrawal are excluded',()=>{
 for(const url of ['https://wordvomit.co.uk/?room=ABCDE','https://wordvomit.co.uk/?screen=tv'])assert.equal(run({choice:'yes',url}).requests.length,0);
 assert.equal(run({choice:'yes',referrer:'https://wordvomit.co.uk/?room=ABCDE'}).requests.length,0);
 assert.equal(run({choice:'yes',age:181*86400000}).requests.length,0);
 const r=run({choice:'yes'});r.storage['wv-analytics-consent-v1']=JSON.stringify({choice:'no',at:Date.now()});r.events.storage({key:'wv-analytics-consent-v1'});assert.equal(r.reloads(),1);assert.equal(r.window['ga-disable-G-KX6B40CHY8'],true);
});

import {actionEvents,completionEvents} from '../shared/analytics.ts';
test('only successful actions and new joins generate named gameplay events',()=>{
 const lobby={code:'ABCDE',isHost:true,phase:'lobby'};
 assert.deepEqual(actionEvents('create',lobby),['game_hosted']);
 assert.deepEqual(actionEvents('join',{...lobby,isHost:false,joined:true}),['game_joined']);
 assert.deepEqual(actionEvents('join',{...lobby,isHost:false}),[]);
 assert.deepEqual(actionEvents('start',{...lobby,phase:'prompt'}),['game_started']);
 assert.deepEqual(actionEvents('replay',lobby),['play_again']);
 assert.deepEqual(actionEvents('create',{...lobby,error:'bad'}),[]);
 assert.deepEqual(actionEvents('watch',{...lobby,watch:true}),[]);
});
test('only observed host result transitions yield completion events once',()=>{
 const vote={code:'ABCDE',isHost:true,phase:'vote',round:4,total:5};
 const result={...vote,phase:'result'};
 assert.deepEqual(completionEvents(vote,result),['round_completed']);
 const final={...vote,round:5};
 assert.deepEqual(completionEvents(final,{...final,phase:'result'}),['round_completed','game_completed']);
 for(const [a,b] of [[null,result],[result,result],[vote,{...result,isHost:false}],[vote,{...result,watch:true}],[vote,{...result,code:'DEMO'}],[vote,{...result,round:5}],[vote,{...result,code:'OTHER'}]])assert.deepEqual(completionEvents(a,b),[]);
});
test('runtime sends only allowlisted event names and destination after consent',()=>{
 const r=run();r.window.WVAnalytics.track('game_hosted');assert.equal(r.window.dataLayer.length,1);
 r.click('yes');
 for(const event of ['game_hosted','game_joined','game_started','round_completed','game_completed','practice_started','play_again'])r.window.WVAnalytics.track(event,{room:'PRIVATE',name:'NAME'});
 r.window.WVAnalytics.track('PRIVATE');
 const sent=r.window.dataLayer.filter(x=>x[0]==='event');
 assert.equal(sent.length,7);
 for(const x of sent)assert.equal(JSON.stringify(x[2]),'{"send_to":"G-KX6B40CHY8"}');
 r.storage['wv-analytics-consent-v1']=JSON.stringify({choice:'no',at:Date.now()});
 r.window.WVAnalytics.track('play_again');assert.equal(r.window.dataLayer.filter(x=>x[0]==='event').length,7);
});
