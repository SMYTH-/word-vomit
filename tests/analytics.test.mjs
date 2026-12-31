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
