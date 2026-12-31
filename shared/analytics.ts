// Map successful gameplay transitions to fixed anonymous event names, not game payloads.
export type AnalyticsEvent='game_hosted'|'game_joined'|'game_started'|'round_completed'|'game_completed'|'practice_started'|'play_again';
type Snapshot={code?:string;phase?:string;isHost?:boolean;watch?:boolean;round?:number;total?:number;joined?:boolean;error?:unknown};
export function actionEvents(action:string,next:Snapshot|null):AnalyticsEvent[]{
 if(!next||next.error||next.watch||next.code==='DEMO')return [];
 if(action==='create'&&next.isHost&&next.phase==='lobby')return ['game_hosted'];
 if(action==='join'&&next.joined===true)return ['game_joined'];
 if(action==='start'&&next.isHost&&next.phase==='prompt')return ['game_started'];
 if(action==='replay'&&next.isHost&&next.phase==='lobby')return ['play_again'];
 return [];
}
export function completionEvents(prev:Snapshot|null,next:Snapshot|null):AnalyticsEvent[]{
 if(!prev||!next||!next.isHost||next.watch||next.code==='DEMO'||prev.code!==next.code||prev.round!==next.round)return [];
 // Only host reports a round once, when its results first arrive. Reloads do not recount.
 if(next.phase!=='result'||!['prompt','sabotage','write','vote'].includes(prev.phase??''))return [];
 return next.round===next.total?['round_completed','game_completed']:['round_completed'];
}
