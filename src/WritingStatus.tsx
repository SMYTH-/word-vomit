import React from 'react';

type Player = {id:string; name:string; active:boolean; ready:boolean};

export function WritingStatus({players,me,watch}:{players:Player[];me?:string;watch?:boolean}) {
  const active = players.filter(p=>p.active);
  const locked = active.filter(p=>p.ready).length;
  const count = `${locked}/${active.length} locked in`;
  const label = (p:Player) => p.name+(p.id===me?' (you)':'');
  const list = () => <div className="lock-players">{active.map(p=><div key={p.id} className={'lock-player '+(p.ready?'locked':'')}><span className="lock-icon" aria-hidden="true">{p.ready?'✓':'…'}</span><span>{label(p)}<small>{p.ready?'Locked in':'Writing'}</small></span></div>)}</div>;
  return <>
    <section className="panel lock-status">
      <div className="sectionhead"><h2>Players</h2><span className="hint">{count}</span></div>
      {list()}
    </section>
    {!watch&&<details className="mobile-lock-dock">
      <summary>
        <span className="dock-heading"><span aria-live="polite">{count}</span><span className="dock-expand">Players <span aria-hidden="true">⌃</span></span></span>
        <span className="dock-players">{active.map(p=><span key={p.id} className={'dock-player'+(p.ready?' locked':'')+(p.id===me?' is-me':'')} title={label(p)+' — '+(p.ready?'Locked in':'Writing')} aria-label={label(p)+' — '+(p.ready?'Locked in':'Writing')} role="img"><span aria-hidden="true">{Array.from(p.name.trim())[0]?.toUpperCase()||'?'}</span><span className="dock-indicator" aria-hidden="true">{p.ready?'✓':'…'}</span></span>)}</span>
      </summary>
      <div className="dock-detail">{list()}</div>
    </details>}
  </>;
}
