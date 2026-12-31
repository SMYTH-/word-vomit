import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {eligibleResults,isBreakTransition} from '../shared/ad-break.ts';

const results={code:'ABCDE',phase:'result',round:2,total:5,watch:false,isHost:false,customCount:0};
const next={...results,round:3,phase:'prompt'};
test('only eligible guest result -> next prompt transition offers ads',()=>{
 assert.equal(eligibleResults(results),true);
 assert.equal(isBreakTransition(results,next),true);
 for(const patch of [{watch:true},{isHost:true},{round:1},{round:5},{customCount:1},{code:'DEMO'},{phase:'vote'},{phase:'write'},{phase:'lobby'}]){
   assert.equal(eligibleResults({...results,...patch}),false);
   assert.equal(isBreakTransition({...results,...patch},next),false);
 }
 for(const patch of [{phase:'result'},{phase:'write'},{phase:'vote'},{phase:'end'},{code:'OTHER'},{round:4},{watch:true},{isHost:true}]){
   assert.equal(isBreakTransition(results,{...next,...patch}),false);
 }
});

const runtime=readFileSync(new URL('../public/ads-runtime.js',import.meta.url),'utf8');
test('real SDK adapter fails closed; consent defaults before tag, no duplicate, callbacks resume, revocation blocks',()=>{
 let requested=[],events={},tcf,done=0;
 const window={};
 const document={currentScript:{dataset:{mode:'google'}},visibilityState:'visible',
  addEventListener:(name,fn)=>events[name]=fn,
  createElement:()=>({dataset:{}}),head:{append:script=>requested.push(script)}};
 vm.runInNewContext(runtime,{window,document,location:{pathname:'/'}});
 assert.equal(window.dataLayer[0][0],'consent');
 assert.equal(window.dataLayer[0][1],'default');
 for(const value of Object.values(window.dataLayer[0][2]))assert.equal(value,'denied');
 assert.equal(requested.length,1);assert.equal(requested[0].dataset.adbreakTest,'on');
 assert.equal(window.WVAds.canBreak(),false);
 assert.equal(window.adsbygoogle.length,0);
 window.__tcfapi=(_cmd,_version,callback)=>tcf=callback;
 window.googlefc.callbackQueue[0].CONSENT_DATA_READY();
 const consent={cmpStatus:'loaded',eventStatus:'useractioncomplete',gdprApplies:true,tcString:'test',purpose:{consents:{1:true}},vendor:{consents:{755:true}}};
 for(const record of [{...consent,gdprApplies:false},{...consent,tcString:''},{...consent,vendor:{consents:{755:false}}},{...consent,eventStatus:'cmpuishown'}]){
   tcf(record,true);assert.equal(window.WVAds.canBreak(),false);
 }
 tcf(consent,true);assert.equal(window.WVAds.canBreak(),false);window.adsbygoogle[0].onReady();assert.equal(window.WVAds.canBreak(),true);
 document.visibilityState='hidden';assert.equal(window.WVAds.canBreak(),false);
 document.visibilityState='visible';window.WVAds.requestBreak(()=>done++);
 assert.equal(window.WVAds.canBreak(),false);
 const placement=window.adsbygoogle.at(-1);
 assert.equal(placement.type,'next');assert.equal(placement.name,'between-rounds');
 placement.adBreakDone();assert.equal(done,1);placement.afterAd();assert.equal(done,1);
 assert.equal(window.WVAds.canBreak(),true);
 window.googlefc.showRevocationMessage=()=>{};
 events.click({target:{closest:()=>({})},preventDefault:()=>{}});
 assert.equal(window.WVAds.canBreak(),false);
 tcf(consent,true);assert.equal(window.WVAds.canBreak(),true);
 requested[0].onerror();assert.equal(window.WVAds.canBreak(),false);
});
test('mock mode never loads a Google script',()=>{
 const window={},requested=[];
 const document={currentScript:{dataset:{mode:'mock'}},visibilityState:'visible',head:{append:script=>requested.push(script)},addEventListener:()=>{}};
 vm.runInNewContext(runtime,{window,document,location:{pathname:'/'},sessionStorage:{getItem:()=> 'yes'}});
 assert.equal(requested.length,0);assert.equal(window.WVAds.canBreak(),true);
});
test('built server public routes and disabled/enabled HTML injection',async()=>{
 if(!existsSync('dist/index.html'))execFileSync(process.platform==='win32'?'npm.cmd':'npm',['run','build'],{stdio:'inherit'});
 const dir=mkdtempSync(join(tmpdir(),'wv-ad-http-'));
 for(const enabled of ['false','true']){
  const port=enabled==='true'?39211:39210;
  const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port),DATA_DIR:dir,ADS_ENABLED:enabled,ADS_TEST_MODE:'mock',ANALYTICS_ENABLED:enabled==='true'?'false':'true'},stdio:['ignore','pipe','pipe']});
  try{
   await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(new Error('server exited '+code)))});
   for(const route of ['/','/how-to-play','/how-to-play.html','/about.html','/faq','/faq.html','/contact.html','/privacy.html']){
     const res=await fetch('http://127.0.0.1:'+port+route);assert.equal(res.status,200,route);const html=await res.text();
     assert.equal(html.includes('src="/ads-runtime.js"'),enabled==='true',route);
     assert.equal(html.includes('pagead2.googlesyndication.com'),false);
     assert.equal(html.includes('src="/analytics-runtime.js"'),enabled==='false',route);
     assert.equal(res.headers.has('set-cookie'),false);
   }
   const tv=await fetch('http://127.0.0.1:'+port+'/?room=ABCDE&screen=tv');const tvHtml=await tv.text();assert.equal(tvHtml.includes('src="/ads-runtime.js"'),false);assert.equal(tvHtml.includes('src="/analytics-runtime.js"'),false);
   const invite=await fetch('http://127.0.0.1:'+port+'/?room=ABCDE');assert.equal((await invite.text()).includes('src="/analytics-runtime.js"'),false);
   for(const route of ['/llms.txt','/llm.txt','/ads.txt','/robots.txt','/sitemap.xml'])assert.equal((await fetch('http://127.0.0.1:'+port+route)).status,200);
   assert.equal((await fetch('http://127.0.0.1:'+port+'/not-a-page')).status,404);
  }finally{child.kill();await new Promise(r=>child.once('exit',r));}
 }
 rmSync(dir,{recursive:true,force:true});
});
