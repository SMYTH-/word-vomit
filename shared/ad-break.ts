// Pure eligibility checks; no ad state is ever sent to the game server.
type View = {code:string;phase:string;round:number;total:number;watch?:boolean;isHost?:boolean;customCount?:number};
export function eligibleResults(view:View|null|undefined):boolean {
  return !!(view&&view.code!=='DEMO'&&!view.watch&&!view.isHost&&view.phase==='result'&&
    view.round>0&&view.round%2===0&&view.round<view.total&&!view.customCount);
}
export function isBreakTransition(prev:View|null|undefined,next:View|null|undefined):boolean {
  return !!(eligibleResults(prev)&&prev&&next&&prev.code===next.code&&
    !next.watch&&!next.isHost&&next.phase==='prompt'&&next.round===prev.round+1);
}
