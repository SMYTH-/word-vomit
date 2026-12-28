import {deck} from '../server/prompts.ts';
import {generateHand,refreshHand,shuffle,glue} from './words.ts';
import {answerText,wordCount} from './tiles.ts';
export type PracticeTwist='classic'|'sabotage'|'mystery';
type TimerMode='all'|'last';
const bots=[{id:'a',name:'Alex'},{id:'b',name:'Sam'}];
const quirky=(hand:string[])=>shuffle(hand.map((w,i)=>glue.includes(w)?-1:i).filter(i=>i>=0));
export const practiceTwists:PracticeTwist[]=['classic','sabotage','mystery'];
export function practicePrompt(previous?:string){return shuffle(deck.filter(p=>p.text!==previous))[0]}
export function newPractice(twist:PracticeTwist='mystery',timerMode:TimerMode='all',seconds=60,previous?:string){
 const hand=generateHand(),rivalHand=generateHand(),secretIndex=quirky(hand)[0];
 return {code:'DEMO',me:'me',isHost:true,format:'party',phase:'prompt',round:1,total:1,seconds,timerMode,ends:0,twist,prompt:practicePrompt(previous),hand,secret:twist==='mystery'?{index:secretIndex,word:hand[secretIndex]}:undefined,forced:undefined,sabotage:twist==='sabotage'?{target:'Alex',options:quirky(rivalHand).slice(0,3).map(index=>({index,word:rivalHand[index]})),chosen:false}:undefined,active:true,players:[{id:'me',name:'You',score:0,active:true,ready:false},...bots.map(p=>({...p,score:0,active:true,ready:false}))],answers:[],winners:[],canVote:true,spent:0,submitted:false,lastCountdown:false,botStart:0,botFinish:0,selectedSabotage:undefined};
}
export function startPractice(g:any,now:number){
 if(g.phase==='prompt'&&g.twist==='sabotage')return {...g,phase:'sabotage',ends:now+20000};
 const special=g.twist==='sabotage'?quirky(g.hand)[0]:undefined;
 return {...g,phase:'write',ends:g.timerMode==='last'?0:now+g.seconds*1000,botStart:now,lastCountdown:false,forced:special===undefined?undefined:{index:special,word:g.hand[special]}};
}
export function choosePracticeSabotage(g:any,index:number,now:number){
 if(g.phase!=='sabotage'||!g.sabotage.options.some((w:any)=>w.index===index))return g;
 return startPractice({...g,selectedSabotage:g.sabotage.options.find((w:any)=>w.index===index).word},now);
}
export function refreshPractice(g:any,tiles:number[]){
 if(g.phase!=='write'||g.submitted)return g;
 const hand=refreshHand(g.hand,new Set([...tiles,g.secret?.index,g.forced?.index]));if(!hand)return g;
 return {...g,hand,spent:g.spent+3,players:g.players.map((p:any)=>p.id==='me'?{...p,score:p.score-3}:p)};
}
const exampleNotes=['ABSOLUTE SAUSAGE CHAOS','SEND HELP. MY PANTS EXPLODE','ROYAL GOOSE DEMANDS BISCUIT TAX','I BLAME THE SUSPICIOUS CHEESE','PLEASE REMOVE THE WET MAYOR','MY GRANDMA IS THE PROBLEM','NO THANK YOU. TOO MUCH GRAVY','LOCAL MAN LOSES HIS TROUSERS'];
function revealPractice(g:any,tiles:number[],now:number){
 const examples=shuffle(exampleNotes).slice(0,2);
 const rows=[{player:'a',text:g.selectedSabotage?examples[0]+' '+g.selectedSabotage.toUpperCase():examples[0]},{player:'b',text:examples[1]}];
 if(wordCount(tiles))rows.push({player:'me',text:answerText(g.hand,tiles)});
 return {...g,phase:'vote',ends:now+40000,lastCountdown:false,submitted:!!wordCount(tiles),players:g.players.map((p:any)=>({...p,ready:p.id!=='me'||!!wordCount(tiles)})),myAnswer:wordCount(tiles)?answerText(g.hand,tiles):undefined,answers:shuffle(rows).map((a,i)=>({...a,id:'slot-'+i,label:String.fromCharCode(65+i),own:a.player==='me'}))};
}
export function submitPractice(g:any,tiles:number[],now:number){
 if(g.phase!=='write'||g.submitted||!wordCount(tiles))return g;
 const next={...g,submitted:true,myAnswer:answerText(g.hand,tiles),botFinish:now,players:g.players.map((p:any)=>p.id==='me'?{...p,ready:true}:p)};
 return next.players.every((p:any)=>p.ready)?revealPractice(next,tiles,now):next;
}
export function tickPractice(g:any,tiles:number[],now:number){
 if(g.phase==='sabotage'&&g.ends<=now)return choosePracticeSabotage(g,g.sabotage.options[0].index,now);
 if(g.phase==='vote'&&g.ends<=now)return votePractice(g,tiles,undefined);
 if(g.phase!=='write')return g;
 const players=g.players.map((p:any)=>{const ready=p.ready||(p.id!=='me'&&(now>=g.botStart+(p.id==='a'?12000:20000)||(g.botFinish&&now>=g.botFinish+(p.id==='a'?1500:3500))));return ready&&!p.ready?{...p,ready:true}:p});
 let next=players.some((p:any,i:number)=>p!==g.players[i])?{...g,players}:g;
 if((g.ends>0&&now>=g.ends)||players.every((p:any)=>p.ready))return revealPractice(next,tiles,now);
 if(g.timerMode==='last'&&!g.lastCountdown&&players.filter((p:any)=>!p.ready).length===1)next={...next,lastCountdown:true,ends:now+10000};
 return next;
}
export function votePractice(g:any,tiles:number[],target?:string){
 if(g.phase!=='vote'||(target&&!g.answers.some((a:any)=>a.id===target&&!a.own)))return g;
 // Example opponents vote randomly among eligible answers, never for themselves.
 const votes=[target,...bots.map(b=>shuffle(g.answers.filter((a:any)=>a.player!==b.id))[0]?.id)];
 const counts=g.answers.map((a:any)=>votes.filter(v=>v===a.id).length);
 const high=Math.max(0,...counts);
 const winners=g.answers.filter((_:any,i:number)=>high>0&&counts[i]===high).map((a:any)=>a.player);
 const answers=g.answers.map((a:any,i:number)=>{
  const own=a.player==='me',bonus=own&&g.secret&&tiles.includes(g.secret.index)?2:0,penalty=own&&g.forced&&!tiles.includes(g.forced.index)?3:0,spent=own?g.spent:0,win=winners.includes(a.player)?2:0;
  return {...a,name:g.players.find((p:any)=>p.id===a.player).name,winner:!!win,award:{votes:counts[i],bonus,penalty,spent,win,total:counts[i]+bonus+win-penalty-spent}};
 });
 const missed=!answers.some((a:any)=>a.own)&& (g.spent||g.forced)?[{id:'me',name:'You',award:{votes:0,bonus:0,win:0,penalty:g.forced?3:0,spent:g.spent,total:-g.spent-(g.forced?3:0)}}]:[];
 return {...g,phase:'result',ends:0,winners,answers,missed,players:g.players.map((p:any)=>({...p,score:p.score+(answers.find((a:any)=>a.player===p.id)?.award.total??(p.id==='me'?missed[0]?.award.total??0:0))+(p.id==='me'?g.spent:0)}))};
}
