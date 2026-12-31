import { env } from "./db.ts";
import {deck} from "./prompts.ts";
import {answerText, validAnswer, wordCount} from "../shared/tiles.ts";
import {generateHand, refreshHand, shuffle, glue} from "../shared/words.ts";
export {generateHand} from "../shared/words.ts";
const sabotagePenalty=3;
const refreshCost=3;
type Player={id:string;publicId:string;name:string;score:number;duels:number};
type Twist='classic'|'sabotage'|'mystery';
type Room={rules:number;host:string;players:Player[];phase:string;format:'party'|'duel'|'pair';twists:Twist[];twist:Twist;round:number;total:number;seconds:number;timerMode?:'all'|'last';lastCountdown?:boolean;prompt:{category:string;text:string};ends:number;hands:Record<string,string[]>;handRevision?:Record<string,number>;spent?:Record<string,number>;drafts:Record<string,{seq:number;words:number[]}>;notes:Record<string,number[]>;answers:Record<string,string>;order:string[];active:string[];targets:Record<string,string>;choices:Record<string,number[]>;forced:Record<string,number>;secret:Record<string,number>;votes:Record<string,string>;ratings?:Record<string,number>;winners:string[];awards:Record<string,{votes:number;rating?:number;bonus:number;win:number;penalty?:number;spent?:number;total:number}>;custom:string[];used:string[]};
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
const fail=(e:string,status=400)=>json({error:e},status);
function dealPrompt(r:Room){
 const pool=[...deck,...r.custom.map(text=>({category:'Your pack',text}))];
 const custom=r.round%3===1?r.custom.filter(text=>!r.used.includes(text)):[];
 const available=pool.filter(p=>!r.used.includes(p.text));const fallback=pool.filter(p=>p.text!==r.prompt.text);
 r.prompt=custom.length?{category:'Your pack',text:shuffle(custom)[0]}:shuffle(available.length?available:fallback)[0];if(!available.length)r.used=[];r.used.push(r.prompt.text);
}
function roundStart(r:Room){
 r.round++;
 dealPrompt(r);
 if((r.round-1)%r.twists.length===0)r.twists=shuffle(r.twists);r.twist=r.twists[(r.round-1)%r.twists.length];r.hands={};r.handRevision={};r.spent={};r.notes={};r.answers={};r.drafts={};r.targets={};r.choices={};r.secret={};r.forced={};r.votes={};r.ratings={};r.winners=[];r.awards={};r.order=[];
 r.active=r.format==='duel'?shuffle(r.players).sort((a,b)=>a.duels-b.duels).slice(0,2).map(p=>p.id):r.players.map(p=>p.id);
 if(r.format==='duel')r.players.forEach(p=>{if(r.active.includes(p.id))p.duels++});
 for(const id of r.active){r.hands[id]=generateHand();const quirky=r.hands[id].map((w,i)=>glue.includes(w)?-1:i).filter(i=>i>=0);if(r.twist==='mystery')r.secret[id]=shuffle(quirky)[0];}
 if(r.twist==='sabotage'){const ring=shuffle(r.active);ring.forEach((id,i)=>{const target=ring[(i+1)%ring.length];r.targets[id]=target;r.choices[id]=shuffle(r.hands[target].map((w,j)=>glue.includes(w)?-1:j).filter(j=>j>=0)).slice(0,3)})}
 r.phase='prompt';r.ends=0;r.lastCountdown=false;
}
function startWrite(r:Room){if(r.twist==='sabotage')for(const id of r.active){const target=r.targets[id];if(r.forced[target]===undefined)r.forced[target]=r.choices[id][0]}r.phase='write';r.lastCountdown=false;r.ends=r.timerMode==='last'?0:Date.now()+r.seconds*1000}
function record(r:Room,id:string,chosen:number[]){if(!wordCount(chosen))return;r.notes[id]=[...chosen];r.answers[id]=answerText(r.hands[id],chosen);}
function voters(r:Room){return r.players.filter(p=>r.format!=='duel'||!r.active.includes(p.id)).map(p=>p.id)}
function ratingVoters(r:Room){return r.players.filter(p=>r.order.some(other=>other!==p.id)).map(p=>p.id)}
function tally(r:Room){
 const pair=r.format==='pair';
 const points=r.order.map(id=>pair?(r.players.reduce((sum,p)=>sum+(p.id!==id?(r.ratings?.[p.id]??0):0),0)):Object.values(r.votes).filter(v=>v===id).length);
 const high=Math.max(0,...points);r.winners=high?r.order.filter((_,i)=>points[i]===high):[];
 for(const [i,id] of r.order.entries()){
  const votes=pair?0:points[i];const rating=pair?points[i]:undefined;const bonus=r.secret[id]!==undefined&&r.notes[id].includes(r.secret[id])?2:0;const win=r.winners.includes(id)?2:0;
  const penalty=r.forced[id]!==undefined&&!r.notes[id].includes(r.forced[id])?sabotagePenalty:0;
  const spent=r.spent?.[id]??0;const total=points[i]+bonus+win-penalty-spent;r.awards[id]={votes,...(pair?{rating}:{}),bonus,win,penalty,spent,total};const p=r.players.find(p=>p.id===id)!;p.score+=total+spent;
 }
 for(const id of r.active){if(!r.answers[id]){const penalty=r.forced[id]!==undefined?sabotagePenalty:0;const spent=r.spent?.[id]??0;if(penalty||spent){r.awards[id]={votes:0,bonus:0,win:0,penalty,spent,total:-penalty-spent};r.players.find(p=>p.id===id)!.score-=penalty}}}
 r.phase='result';r.ends=0;
}
function reveal(r:Room){for(const id of r.active){if(!r.answers[id]&&r.drafts[id]?.words.length)record(r,id,r.drafts[id].words)}r.order=shuffle(Object.keys(r.answers));if(r.format==='pair'?ratingVoters(r).length===0:r.order.length<2){tally(r);return}r.phase='vote';r.ends=Date.now()+40000;}
function advance(r:Room){if(r.phase==='sabotage'&&(Date.now()>=r.ends||r.active.every(id=>r.forced[r.targets[id]]!==undefined))){startWrite(r);return true}if(r.phase==='write'){const waiting=r.active.filter(id=>!r.answers[id]).length;if(!waiting||(r.ends>0&&Date.now()>=r.ends)){reveal(r);return true}if(r.timerMode==='last'&&waiting===1&&!r.lastCountdown){r.ends=Date.now()+10000;r.lastCountdown=true;return true}}if(r.phase==='vote'&&(Date.now()>=r.ends||(r.format==='pair'?ratingVoters(r).every(id=>r.ratings?.[id]!==undefined):voters(r).every(id=>r.votes[id]||!r.order.some(other=>other!==id))))){tally(r);return true}return false}
function view(r:Room,id:string,code:string,version:number,watch=false){const pid=(key:string)=>r.players.find(p=>p.id===key)?.publicId;const result=['result','end'].includes(r.phase);const voting=r.phase==='vote';const hand=watch?[]:r.hands[id]??[];return {version,code,watch,isHost:!watch&&r.host===id,me:watch?undefined:pid(id),players:r.players.map(p=>({id:p.publicId,name:p.name,score:p.score,ready:!!r.answers[p.id],active:r.active.includes(p.id),voted:r.format==='pair'?r.ratings?.[p.id]!==undefined:!!r.votes[p.id]})),phase:r.phase,format:r.format,twist:r.twist,twists:r.twists,round:r.round,total:r.total,seconds:r.seconds,timerMode:r.timerMode??'all',lastCountdown:r.phase==='write'&&!!r.lastCountdown,prompt:r.prompt,ends:r.ends,hand,handRevision:watch?0:r.handRevision?.[id]??0,spent:watch?0:r.spent?.[id]??0,draft:watch?[]:r.drafts[id]?.words??[],submitted:!watch&&!!r.answers[id],myAnswer:watch?undefined:r.answers[id],active:!watch&&r.active.includes(id),canVote:!watch&&(r.format==='pair'?ratingVoters(r).includes(id):voters(r).includes(id)),myRating:watch?undefined:r.ratings?.[id],myVote:watch||!r.votes[id]?undefined:"slot-"+r.order.indexOf(r.votes[id]),secret:!watch&&r.secret[id]!==undefined?{index:r.secret[id],word:hand[r.secret[id]]}:undefined,forced:!watch&&r.forced[id]!==undefined?{index:r.forced[id],word:hand[r.forced[id]]}:undefined,sabotage:r.phase==='sabotage'&&!watch&&r.targets[id]?{target:r.players.find(p=>p.id===r.targets[id])?.name,options:r.choices[id].map(index=>({index,word:r.hands[r.targets[id]][index]})),chosen:r.forced[r.targets[id]]!==undefined}:undefined,answers:voting||result?r.order.map((key,i)=>({id:"slot-"+i,label:String.fromCharCode(65+i),text:r.answers[key],winner:result&&r.winners.includes(key),own:!watch&&key===id,name:result?r.players.find(p=>p.id===key)?.name:undefined,award:result?r.awards[key]:undefined,secret:result&&r.secret[key]!==undefined&&r.notes[key].includes(r.secret[key])?r.hands[key][r.secret[key]]:undefined})):[],missed:result?r.active.filter(key=>!r.answers[key]&&(r.awards[key]?.penalty||r.awards[key]?.spent)).map(key=>({id:pid(key),name:r.players.find(p=>p.id===key)?.name,award:r.awards[key]})):[],winners:r.winners.map(pid),customCount:r.custom.length};}
export async function POST(req:Request){
try {
 const db=env.DB;const data=await req.json() as any;const action=data.action;const id=String(data.id||'');const name=String(data.name||'').trim().slice(0,24);const code=String(data.code||'').toUpperCase().trim();const watch=action==='watch';
 if(!watch&&!/^[a-f0-9-]{36}$/i.test(id))return fail('Please reload to reconnect.');
 if(action==='create'){
  if(!name)return fail('Enter your nickname.');
  const twists:Twist[]=Array.isArray(data.twists)?[...new Set<Twist>(data.twists.filter((s:any)=>['classic','sabotage','mystery'].includes(s)))]:[];
  const custom=Array.isArray(data.custom)?[...new Set<string>(data.custom.filter((p:any)=>typeof p==='string').map((p:string)=>p.trim().slice(0,180)).filter((p:string)=>p.length>=4))].slice(0,40):[];
  for(let i=0;i<8;i++){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const c=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>alphabet[v%alphabet.length]).join('');const r:Room={rules:3,host:id,players:[{id,publicId:crypto.randomUUID(),name,score:0,duels:0}],phase:'lobby',format:data.format==='pair'?'pair':data.format==='duel'?'duel':'party',twists:shuffle(twists.length?twists:['classic','sabotage','mystery']),twist:'classic',round:0,total:[5,7,10].includes(data.total)?data.total:5,seconds:[45,60,90,180].includes(data.seconds)?data.seconds:60,timerMode:data.timerMode==='last'?'last':'all',prompt:{category:'',text:''},ends:0,hands:{},drafts:{},notes:{},answers:{},order:[],active:[],targets:{},choices:{},forced:{},secret:{},votes:{},ratings:{},winners:[],awards:{},custom,used:[]};const result=await db.prepare('INSERT OR IGNORE INTO rooms (code,state,version,updated) VALUES (?,?,0,?)').bind(c,JSON.stringify(r),Date.now()).run();if(result.meta.changes)return json(view(r,id,c,0))}
  return fail('Could not create room. Try again.',503)
 }
 for(let attempts=0;attempts<12;attempts++){
  const row=await db.prepare('SELECT state,version,updated FROM rooms WHERE code=?').bind(code).first<{state:string;version:number;updated:number}>();
  if(!row||Date.now()-row.updated>86400000)return fail('Room not found. Check the code.',404);
  const r=JSON.parse(row.state) as Room;if(r.rules!==3)return fail('This room belongs to the earlier version. Create a new room.',409);
  let changed=advance(r);let joined=false;const member=r.players.find(p=>p.id===id);const host=id===r.host;
  if(watch){/* TV mode has no write access. */}
  else if(action==='join'&&!member){if(!name)return fail('Enter your nickname.');if(r.phase!=='lobby')return fail('This game has already started.');if(r.players.length>=(r.format==='pair'?2:12))return fail('This room is full.');r.players.push({id,publicId:crypto.randomUUID(),name,score:0,duels:0});changed=true;joined=true;}
  else if(!member)return fail('Join this room first.',403)
  else if(action==='start'){if(!host||r.phase!=='lobby')return fail('Only the host can start.');if(r.players.length<(r.format==='pair'?2:3))return fail(r.format==='pair'?'You need 2 players.':'You need at least 3 players.');roundStart(r);changed=true}
  else if(action==='begin'){if(!host||r.phase!=='prompt')return fail('Only the host can start the timer.');if(r.twist==='sabotage'){r.phase='sabotage';r.ends=Date.now()+20000}else startWrite(r);changed=true}
  else if(action==='skip'){if(!host||data.round!==r.round||r.phase!=='prompt'||data.prompt!==r.prompt.text)return fail('Only the host can skip the current prompt before writing starts.');dealPrompt(r);changed=true}
  else if(action==='sabotage'){if(r.phase!=='sabotage'||!r.active.includes(id)||data.round!==r.round)return fail('Sabotage is closed.');const target=r.targets[id];if(r.forced[target]!==undefined||!r.choices[id].includes(data.index))return fail('Choose one of the offered words.');r.forced[target]=data.index;changed=true;}
  else if(action==='refresh'){
   if(r.phase!=='write'||!r.active.includes(id)||r.answers[id]||data.round!==r.round)return fail('You can only refresh while writing.');
   const revision=r.handRevision?.[id]??0;
   if(data.handRevision!==revision)return fail('Your hand has changed. Please try again.',409);
   const hand=r.hands[id];const chosen=data.words;
   if(!validAnswer(chosen,hand)||!Number.isFinite(data.seq)||data.seq<=(r.drafts[id]?.seq??0))return fail('Your draft has changed. Please try again.',409);
   const protectedTiles=new Set([...chosen,r.forced[id],r.secret[id]]);
   const replacements=refreshHand(hand,protectedTiles);if(!replacements)return fail('Not enough new words to refresh.');
   member.score-=refreshCost;(r.spent??={})[id]=(r.spent?.[id]??0)+refreshCost;
   (r.handRevision??={})[id]=revision+1;r.hands[id]=replacements;r.drafts[id]={seq:data.seq,words:chosen};changed=true;
  }
  else if(action==='draft'||action==='submit'){if(r.phase!=='write'||!r.active.includes(id)||r.answers[id]||data.round!==r.round){if(action==='draft')return json(view(r,id,code,row.version));return fail('Writing time has ended or you already submitted.')}if((data.handRevision??0)!==(r.handRevision?.[id]??0)){if(action==='draft')return json(view(r,id,code,row.version));return fail('Your hand has changed. Please try again.',409)}const words=data.words;const tiles=r.hands[id];if(!validAnswer(words,tiles,action==='submit'))return fail('Choose up to 10 words and 12 punctuation tiles.');if(action==='draft'){if(Number.isFinite(data.seq)&&data.seq>(r.drafts[id]?.seq??0)){r.drafts[id]={seq:data.seq,words};changed=true}}else{record(r,id,words);changed=true}}
  else if(action==='rate'){if(r.format!=='pair'||r.phase!=='vote'||!ratingVoters(r).includes(id)||r.ratings?.[id]!==undefined||data.round!==r.round)return fail('Rating is unavailable.');if(!Number.isInteger(data.rating)||data.rating<1||data.rating>5)return fail('Choose a rating from 1 to 5.');(r.ratings??={})[id]=data.rating;changed=true}
  else if(action==='vote'){if(r.format==='pair'||r.phase!=='vote'||!voters(r).includes(id)||r.votes[id]||data.round!==r.round)return fail('Voting is unavailable.');const target=typeof data.target==="string"&&/^slot-[0-9]+$/.test(data.target)?r.order[Number(data.target.slice(5))]:undefined;if(!target||target===id||!r.answers[target])return fail('Vote for another response.');r.votes[id]=target;changed=true}
  else if(action==='next'){if(!host||r.phase!=='result')return fail('Only the host can continue.');if(r.round>=r.total)r.phase='end';else roundStart(r);changed=true}
  else if(action==='replay'){if(!host||r.phase!=='end')return fail('Only the host can restart.');r.players.forEach(p=>{p.score=0;p.duels=0});r.round=0;r.used=[];r.phase='lobby';r.answers={};r.order=[];r.active=[];r.hands={};r.handRevision={};r.spent={};r.votes={};r.ratings={};r.winners=[];r.awards={};r.ends=0;changed=true}
  else if(!['join','state'].includes(action))return fail('Unknown action.');
  changed=advance(r)||changed;
  if(!changed)return json(view(r,id,code,row.version,watch));
  const result=await db.prepare('UPDATE rooms SET state=?,version=version+1,updated=? WHERE code=? AND version=?').bind(JSON.stringify(r),Date.now(),code,row.version).run();if(result.meta.changes)return json({...view(r,id,code,row.version+1,watch),...(joined?{joined:true}:{})})
 }
 return fail('Room is busy. Try again.',409)
} catch(e){console.error(e);return fail('Something went wrong. Try again.',500)}
}
