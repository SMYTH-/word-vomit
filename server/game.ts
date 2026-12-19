import { env } from "./db.ts";

const prompts=[
["How to tell someone you've run out of toilet paper", "done dump send help paper toilet emergency naked disaster stuck please spare roll situation bum wet sock"],
["What to say when you accidentally like your ex's photo", "sorry accident finger stalker love delete phone mistake mum revenge drunk hello panic never saw"],
["Your excuse for being late to work", "traffic boss dog sleep alarm disaster trousers alien coffee lost bus drunk bathroom angry grandma"],
["What to say when the waiter asks how your food is", "delicious horrible chef raw chicken crunchy suspicious dead expensive sauce please refund sick lovely"],
["A terrible wedding vow", "forever maybe wife husband love divorce rent money pizza snore toilet promise until death snacks"],
["How to break up with someone over text", "sorry love it's you me goodbye refund relationship chicken freedom nice try phone dead"],
["What to shout when you find a spider in your bedroom", "massive hairy monster bed help kill run house burn eight legs nightmare mum please"],
["Your new slogan for a budget airline", "cheap fly maybe land luggage knees broken toilet pilot please survive holiday refund"],
["What to write in a letter to your noisy neighbours", "dear noise upstairs music bed stop angry please dance ceiling sleep police grandma"],
["What to say when you've forgotten someone's name", "hello mate boss friend human legend stranger sorry birthday amazing face forgot memory"],
["Your last words before a disastrous first date", "love garlic breath toilet pants nervous restaurant sorry champagne lonely mum help"],
["How to explain a mysterious stain on the sofa", "dog chocolate accident wine blood paint suspect detective sofa evidence sorry dinner mystery"],
["A warning label for your best friend", "danger loud drunk snacks fragile emotional chaos kiss feed beer sleep never trust"],
["What to say after burning Christmas dinner", "turkey fire smoke festive dinner takeaway sorry mum black crispy oven miracle hungry"],
["How to ask for a pay rise", "boss money please rent broke brilliant work genius deserve holiday salary chicken help"],
["A message to your boss after replying all by mistake", "email office keyboard embarrassing corporate apology"],
["An excuse for turning up to a funeral in fancy dress", "costume funeral clown outfit balloon"],
["Your speech after winning a competition you didn't enter", "trophy speech surprise fraud winner"],
["A review of the world's worst hotel", "hotel bed pillow room shower holiday"],
["A note left by a burglar who found nothing worth stealing", "burglar house empty loot cupboard"],
["A message to the person who ate your lunch at work", "lunch sandwich fridge thief office"],
["A terrible motto for a dating app", "date match profile swipe romance"],
["A resignation letter from a garden gnome", "garden gnome lawn hat resignation"],
["An apology to the bride after ruining her wedding photos", "wedding photo bride camera"],
["Your explanation for an unidentifiable noise in the attic", "attic noise creature ceiling footsteps"],
["The opening line of the worst motivational speech", "motivation speech ambition dreams"],
["Your excuse for accidentally joining a yoga class", "yoga exercise stretch mat"],
["A message to your neighbour about their curious lawn ornament", "neighbour lawn decoration statue"],
["An advert for a truly terrible mattress", "mattress bed back spring sleep"],
["Your last words before a terrible karaoke performance", "karaoke microphone song stage"],
["A doctor's note for someone who's allergic to Mondays", "doctor allergy monday sick work"],
["A warning sign outside a petting zoo", "zoo pet goat llama sheep"],
["A postcard from the world's most disappointing holiday", "postcard beach rain hotel tourist"],
["Your excuse for taking a shopping trolley home", "shopping trolley supermarket wheel"],
["A sales pitch for a useless kitchen gadget", "kitchen gadget spoon blender"],
["What your dog would text you while you're at work", "dog text walk treats bark"],
["What a ghost would put on its dating profile", "ghost haunt date invisible"],
["A notice in the world's worst public toilet", "toilet bathroom loo flush cubicle"],
["A complaint to a magician who made your wallet disappear", "magic magician wallet trick"],
["The first law of a town run by toddlers", "town mayor toddler toys"],
["Instructions for surviving a family reunion", "family reunion cousin aunt uncle"],
["A note to someone who parks like an absolute menace", "car parking space bumper"],
["An explanation for a goat in your living room", "goat living room pet sofa"],
["A ransom note for a missing office mug", "office mug tea cup"],
["The worst possible slogan for a gym", "gym weights sweat exercise"],
["Your excuse for arriving at the wrong wedding", "wedding guest bride groom"],
["A note from a houseplant threatening to leave", "plant pot water leaf"],
["A text from someone stuck inside a very small lift", "lift elevator stuck button"],
["A review of a pair of trousers that betrayed you", "trousers pants zipper seam"],
["An apology after setting off a fire alarm with toast", "toast smoke fire alarm bread"],
["The title of your disappointing autobiography", "book life autobiography story"],
["A fortune cookie that ruins your whole evening", "fortune cookie future fate"],
["An announcement made by a very bored train driver", "train station driver delay"],
["A sign at a restaurant where nobody can cook", "restaurant food chef sign"],
["A letter to the tooth fairy demanding a pay rise", "tooth fairy tooth money"],
["Advice from an incredibly irresponsible life coach", "coach advice success failure"],
["A message to your date after forgetting their name again", "date name romance text"],
["How to convince your cat to pay rent", "cat rent landlord tenant"],
["A review of a sandwich that's mostly air", "sandwich bread empty lunch"],
["The wedding speech of a very jealous best man", "wedding speech best man envy"],
["An excuse for wearing slippers to a job interview", "interview slippers job shoes"],
["A perfume advert that makes nobody want to smell it", "perfume smell scent bottle"],
["A complaint to a plumber about your mysterious pipes", "plumber pipes leak drain"],
["A note to whoever put pineapple on your pizza", "pizza pineapple cheese"],
["What to write on a birthday cake for an enemy", "birthday cake candles icing"],
["A message from the moon to Earth", "moon earth space planet"],
["The first sentence of an extremely boring thriller", "thriller mystery detective book"],
["A warning label for a haunted microwave", "microwave haunted kitchen"],
["An explanation for having a thousand rubber ducks", "duck rubber bath collection"],
["A text to your mum after a terrible haircut", "hair haircut mum barber"],
["A slogan for a very unreliable alarm clock", "alarm clock wake sleep"],
["A complaint about the service in a haunted house", "ghost haunt house service"],
["A diplomatic statement from two arguing pigeons", "pigeon birds argument peace"],
["Your excuse for wearing somebody else's coat", "coat jacket clothes mistake"],
["A note from a parcel delivered to the wrong address", "parcel delivery post address"],
["What to say after accidentally waving at a stranger", "wave stranger hello awkward"],
["A very honest job advert for Santa's helper", "santa elf job christmas"],
["A note on a fridge full of mysterious leftovers", "fridge leftovers food container"],
["A terrible team name for a pub quiz", "pub quiz trivia team"],
["A review from the world's least impressed museum visitor", "museum art painting visitor"],
["The worst excuse for missing a birthday party", "birthday party excuse"],
["A message from somebody who has just sat on wet paint", "wet paint bench trousers"],
["What to say when your online shopping order arrives in miniature", "shopping delivery tiny parcel"],
["A review of a hotel pillow that feels like a brick", "hotel pillow brick bed"],
["A note to the person taking too long in the shower", "shower bathroom water"],
["A very honest description of your cooking skills", "cook kitchen dinner skills"],
["Your announcement after becoming king for one day", "king queen crown kingdom"],
["A sign at the entrance to an extremely dodgy theme park", "theme park rides admission"],
["What a toddler would say in a board meeting", "toddler business office meeting"],
["A terrible opening line for a murder mystery novel", "mystery detective crime novel"],
["A complaint to a beekeeper about their noisy pets", "bee honey buzzing keeper"],
["A warning to the next person who uses your phone charger", "phone charger cable battery"],
["A deeply unhelpful weather forecast", "weather rain sun storm"],
["Your first words after waking up from a ten-year nap", "nap sleep bed years"],
["A message to a friend who keeps spoiling films", "film spoiler cinema popcorn"],
["A slogan for a school that teaches only terrible habits", "school student lesson habits"],
["An apology for bringing the wrong dish to a dinner party", "dinner party food dish"],
["A sign on the door of a very exclusive nightclub", "nightclub dance music door"],
["A note left by a hamster escaping its cage", "hamster cage wheel escape"],
["A message to your future self after a chaotic night out", "future night party regret"],
["The worst compliment to receive on a first date", "compliment date romantic"],
["A note explaining why your fridge is full of lemons", "fridge lemon fruit"],
["A formal complaint about a suspiciously warm swimming pool", "pool swimming warm water"],
["Your opening statement in a trial about stolen biscuits", "court trial biscuits judge"],
["Advice for visitors meeting your very strange family", "family visitors advice"],
["A message to the person who keeps stealing your pens", "pen office thief pencil"],
["An excuse for mistakenly joining a guided tour", "tour guide tourist wrong"],
["The opening line of a terrible children's bedtime story", "bedtime story child fairy"],
["A note from the world's most dramatic postman", "postman mail letter parcel"],
["Your official statement after a disastrous barbecue", "barbecue sausage smoke grill"],
["A warning sign above a very suspicious vending machine", "vending machine snack money"],
["A text to somebody who has stolen your favourite seat", "seat chair stole sofa"],
["A public apology from a disgraced ice cream van", "ice cream van apology"],
["A motivational quote for someone who has lost their keys", "key lost motivation"],
["The worst thing to write in a guest book", "guest book visit comment"],
["Your excuse for arriving at work with glitter everywhere", "glitter office work excuse"],
["What an alien might complain about at an English pub", "alien pub beer planet"],
["A note left after borrowing someone's car and returning it dirty", "car borrow dirty road"],
["A slogan for a very unpopular toothpaste", "toothpaste toothbrush teeth mint"],
["An announcement on a flight where the pilot is embarrassed", "flight pilot plane passenger"],
["A review of a chair that makes a strange noise", "chair noise furniture"],
["The worst advice to give someone buying their first house", "house buyer property advice"],
["A message to the person who made your coffee with salt", "coffee salt caf\u00e9 drink"],
["A very odd invitation to a garden party", "garden party invitation"],
["An explanation for a mystery smell in the office", "office smell mystery air"],
];
const common="I you we it my your the a is am are was have has no not yes very so too with for in on at to of and but can cannot will just don't now again this that good bad big little why what oh well need want more less".split(" ");
// An original shared vocabulary, independent of the prompt deck.
const extra="banana nonsense awkward chaos wizard fart mysterious tiny enormous pants potato dinosaur bossy grandma terrifying screaming crying suspicious magic monster badger sausage cheese biscuits penguin butt spicy fancy terrible handsome glorious dramatic tragic rubbish brilliant wet sticky slippery crusty spicy sweaty disgusting magnificent absolutely secretly definitely probably literally quickly slowly yesterday tomorrow today suddenly forever because before after instead never always everybody somebody nobody somewhere nowhere everything nothing something anything alright oops wow ouch uh oh hey please thanks cheers explain forgive run walk eat drink smash crash kiss hug hide escape dance sing scream shout whisper cry laugh fart burp poop sleep wake drive fly sink explode melt burn steal borrow buy sell return send fetch save rescue call text reply delete forget remember regret pretend blame admit love hate need want hope wish think know understand believe make take get give bring put go come say tell ask find lose keep stop start finish live die work play win lose fail pass pay spend owe broke rich hungry thirsty sleepy tired angry sad happy scared confused proud ashamed embarrassed nervous jealous awkward lonely desperate hopeless wonderful terrible weird strange cute sweet ugly glorious stupid clever ridiculous enormous microscopic hot cold hard soft wet dry loud quiet smooth rough clean dirty good bad old young new empty full broken lost missing secret special free expensive cheap meanwhile however therefore unless although if then when where who which whose how why what yes no maybe ouch".split(" ");
type Player={id:string;publicId:string;name:string;score:number};
type Room={rules:number;host:string;players:Player[];phase:string;mode:'judge'|'group';round:number;seconds:number;prompt:number;ends:number;hands:Record<string,string[]>;pool:string[];answers:Record<string,string>;usedTiles:Record<string,number[]>;drafts:Record<string,{seq:number;words:number[]}>;order:string[];readIndex:number;judge:string;nominee:string;rejected:boolean;votes:Record<string,string>;winners:string[];used:number[]};
function shuffle<T>(a:T[]){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
function pool(){const words=[...new Set([...prompts.flatMap(p=>p[1].split(" ")),...extra])];return shuffle([...Array.from({length:5},()=>[...common,...common,...words]).flat()])}
function draw(r:Room){if(r.pool.length<75)r.pool.push(...pool());return r.pool.splice(0,75)}
function start(r:Room){
r.round++;let available=prompts.map((_,i)=>i).filter(i=>!r.used.includes(i));if(!available.length){r.used=[];available=prompts.map((_,i)=>i).filter(i=>i!==r.prompt)}r.prompt=available[Math.floor(Math.random()*available.length)]??0;r.used.push(r.prompt);
r.answers={};r.usedTiles={};r.drafts={};r.order=[];r.readIndex=0;r.judge='';r.nominee='';r.rejected=false;r.votes={};r.winners=[];
if(r.round===1){r.pool=pool();r.hands={};r.players.forEach(p=>r.hands[p.id]=draw(r))}
r.phase='prompt';r.ends=0;
}
function record(r:Room,id:string,words:number[]){r.usedTiles[id]=words;r.answers[id]=words.map(w=>r.hands[id][w]).join(' ');r.order.unshift(id)}
function finish(r:Room,winner?:string){r.winners=winner?[winner]:[];r.players.forEach(p=>{if(p.id===winner)p.score++});r.phase='result';r.ends=0;
for(const p of r.players){const selected=new Set(r.usedTiles[p.id]??[]);const keep:string[]=[];r.hands[p.id].forEach((w,i)=>{if(selected.has(i))r.pool.push(w);else keep.push(w)});r.hands[p.id]=keep}
r.pool=shuffle(r.pool);for(const p of r.players){while(r.hands[p.id].length<75){if(!r.pool.length)r.pool=pool();r.hands[p.id].push(r.pool.shift()!)}}
}
function reveal(r:Room){for(const p of r.players){if(!r.answers[p.id]&&r.drafts[p.id]?.words.length)record(r,p.id,r.drafts[p.id].words)}if(!r.order.length){finish(r);return}r.phase='read';r.readIndex=0;r.ends=0}
function finishGroup(r:Room){const counts=r.order.map(id=>({id,count:Object.values(r.votes).filter(v=>v===id).length}));const max=Math.max(0,...counts.map(c=>c.count));const tied=counts.filter(c=>c.count===max);finish(r,max?shuffle(tied)[0]?.id:undefined)}
function confirm(r:Room){const needed=Math.floor((r.players.length-1)/2)+1;const yes=Object.values(r.votes).filter(v=>v==='yes').length;const no=Object.values(r.votes).filter(v=>v==='no').length;
if(yes>=needed){finish(r,r.judge);return true}if(no>=needed||Date.now()>=r.ends||Object.keys(r.votes).length===r.players.length-1){r.phase='judge';r.rejected=true;r.nominee='';r.votes={};r.ends=0;if(r.order.every(x=>x===r.judge))finish(r);return true}return false}
function advance(r:Room){if(r.phase==='write'&&(Date.now()>=r.ends||Object.keys(r.answers).length===r.players.length)){reveal(r);return true}if(r.phase==='confirm')return confirm(r);if(r.phase==='vote'&&(Date.now()>=r.ends||Object.keys(r.votes).length===r.players.length)){finishGroup(r);return true}return false}
function view(r:Room,id:string,code:string,version:number){const publicId=(key:string)=>r.players.find(p=>p.id===key)?.publicId;const visible=['spin','judge','confirm','vote','result','end'].includes(r.phase)?r.order:r.phase==='read'?r.order.slice(0,r.readIndex+1):[];return {version,code,isHost:r.host===id,me:publicId(id),players:r.players.map(p=>({id:p.publicId,name:p.name,score:p.score,ready:!!r.answers[p.id],voted:!!r.votes[p.id]})),phase:r.phase,mode:r.mode,round:r.round,total:5,seconds:r.seconds,prompt:r.round?prompts[r.prompt][0]:'',ends:r.ends,hand:r.hands[id]??[],submitted:!!r.answers[id],myAnswer:r.answers[id],draft:r.drafts[id]?.words??[],myVote:r.phase==='confirm'?r.votes[id]:publicId(r.votes[id]),answers:visible.map(key=>({id:publicId(key),text:r.answers[key],name:r.players.find(p=>p.id===key)?.name,count:r.mode==='group'&&['result','end'].includes(r.phase)?Object.values(r.votes).filter(v=>v===key).length:undefined})),readIndex:r.readIndex,answerTotal:r.order.length,judge:publicId(r.judge),nominee:publicId(r.nominee),rejected:r.rejected,winners:r.winners.map(publicId)};}
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
const fail=(error:string,status=400)=>json({error},status);
export async function POST(req:Request){
try{
const db=env.DB;if(!db)return fail('Game storage is unavailable.',503);
const data=await req.json() as any;const {action}=data;const id=String(data.id||'');const name=String(data.name||'').trim().slice(0,24);const code=String(data.code||'').toUpperCase().trim();
if(!/^[a-f0-9-]{36}$/i.test(id))return fail('Please reload to reconnect.');
if(action==='create'){
if(!name)return fail('Enter your nickname.');
for(let i=0;i<8;i++){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const c=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>alphabet[v%alphabet.length]).join('');const r:Room={rules:2,host:id,players:[{id,publicId:crypto.randomUUID(),name,score:0}],phase:'lobby',mode:data.judging==='group'?'group':'judge',round:0,seconds:[60,90,120].includes(data.seconds)?data.seconds:90,prompt:0,ends:0,hands:{},pool:[],answers:{},usedTiles:{},drafts:{},order:[],readIndex:0,judge:'',nominee:'',rejected:false,votes:{},winners:[],used:[]};const result=await db.prepare('INSERT OR IGNORE INTO rooms (code,state,version,updated) VALUES (?,?,0,?)').bind(c,JSON.stringify(r),Date.now()).run();if(result.meta.changes)return json(view(r,id,c,0));}
return fail('Could not create room. Try again.',503);
}
for(let attempts=0;attempts<12;attempts++){
const row=await db.prepare('SELECT state,version,updated FROM rooms WHERE code=?').bind(code).first<{state:string;version:number;updated:number}>();
if(!row||Date.now()-row.updated>86400000)return fail('Room not found. Check the code.',404);
const r=JSON.parse(row.state) as Room;if(r.rules!==2)return fail('This room uses the old rules. Create a new room.',409);
let changed=advance(r);const member=r.players.find(p=>p.id===id);
if(action==='join'&&!member){if(!name)return fail('Enter your nickname.');if(r.phase!=='lobby')return fail('This game has already started.');if(r.players.length>=12)return fail('This room is full.');r.players.push({id,publicId:crypto.randomUUID(),name,score:0});changed=true;}
else if(!member)return fail('Join this room first.',403);
else if(action==='start'){if(id!==r.host||r.phase!=='lobby')return fail('Only the host can start.');if(r.players.length<3)return fail('You need at least 3 players.');start(r);changed=true;}
else if(action==='begin'){if(id!==r.host||r.phase!=='prompt')return fail('Only the host can start the timer.');r.phase='write';r.ends=Date.now()+r.seconds*1000;changed=true;}
else if(action==='draft'||action==='submit'){
if(r.phase!=='write'||r.answers[id]||data.round!==r.round){if(action==='draft')return json(view(r,id,code,row.version));return fail('Writing time has ended or you already submitted.')}
const words=data.words;const tiles=r.hands[id];if(!Array.isArray(words)||words.length>75||(action==='submit'&&!words.length)||new Set(words).size!==words.length||words.some(w=>!Number.isInteger(w)||w<0||w>=tiles.length))return fail('Choose valid tiles.');
if(action==='draft'){if(Number.isFinite(data.seq)&&data.seq>(r.drafts[id]?.seq??0)){r.drafts[id]={seq:data.seq,words};changed=true;}}
else{record(r,id,words);changed=true;}
}
else if(action==='readNext'){if(id!==r.host||r.phase!=='read')return fail('Only the host can reveal the next note.');if(r.readIndex+1<r.order.length)r.readIndex++;else{r.phase=r.mode==='judge'?'spin':'vote';r.ends=r.mode==='group'?Date.now()+45000:0}changed=true;}
else if(action==='spin'){if(id!==r.host||r.phase!=='spin')return fail('Only the host can spin.');r.judge=shuffle(r.players)[0].id;r.phase='judge';changed=true;}
else if(action==='pick'){if(id!==r.judge||r.phase!=='judge')return fail('Only the judge can choose.');const target=r.players.find(p=>p.publicId===data.target)?.id;if(!target||!r.answers[target]||(target===id&&r.rejected))return fail('Choose an eligible answer.');if(target===id){r.nominee=id;r.phase='confirm';r.votes={};r.ends=Date.now()+45000}else finish(r,target);changed=true;}
else if(action==='confirm'){if(r.phase!=='confirm'||id===r.judge||r.votes[id]||!['yes','no'].includes(data.choice))return fail('This vote is unavailable.');r.votes[id]=data.choice;changed=true;}
else if(action==='vote'){if(r.phase!=='vote'||r.votes[id])return fail('Voting has ended or you already voted.');const target=r.players.find(p=>p.publicId===data.target)?.id;if(!target||target===id||!r.answers[target])return fail('Choose another player’s answer.');r.votes[id]=target;changed=true;}
else if(action==='next'){if(id!==r.host||r.phase!=='result')return fail('Only the host can continue.');if(r.players.some(p=>p.score>=5))r.phase='end';else start(r);changed=true;}
else if(action==='replay'){if(id!==r.host||r.phase!=='end')return fail('Only the host can restart.');r.players.forEach(p=>p.score=0);r.phase='lobby';r.round=0;r.used=[];r.answers={};r.votes={};r.winners=[];r.hands={};r.pool=[];r.drafts={};r.order=[];r.usedTiles={};r.judge='';changed=true;}
else if(!['join','state'].includes(action))return fail('Unknown action.');
changed=advance(r)||changed;
if(!changed)return json(view(r,id,code,row.version));
const res=await db.prepare('UPDATE rooms SET state=?,version=version+1,updated=? WHERE code=? AND version=?').bind(JSON.stringify(r),Date.now(),code,row.version).run();if(res.meta.changes)return json(view(r,id,code,row.version+1));
}
return fail('Room is busy. Try again.',409);
}catch(e){console.error(e);return fail('Something went wrong. Try again.',500);}
}
