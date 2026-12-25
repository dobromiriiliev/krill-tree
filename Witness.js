// Runs in the guest window's isolated content world. Only read the active
// game's visible labels. Never handle keystrokes or submit an answer.
(function capture(){
 if(location.origin!=='https://krillion.io'||!['/','/unlimited/classic','/unlimited/classic/'].includes(location.pathname)||!document.body)return null;
 const t=document.body.innerText;
 const m=t.match(/(?:^|\n)(ENDLESS )?DIVE #(\d+)\s*(?:\n|$)/);
 if(m && t.includes('BEGIN DESCENT')){
  globalThis.krillObservation={mode:(m[1]?'Endless':'Daily')+' #'+m[2],location:location.pathname,pending:null};return null;
 }
 const state=globalThis.krillObservation;
 if(!state || state.location!==location.pathname)return null;
 const q=t.match(/PROMPT ([1-7]) OF 7\n([^\n]{1,400})\n▼/);
 if(q){
  const pair=t.match(/“([A-Za-z]{1,30})”\s*→\s*corrects to\s*“([^”\n]{1,180})”\s*submit again to confirm/i);
  if(pair){
   state.pending={word:pair[1].toLowerCase(),answer:pair[2],question:q[2],slot:Number(q[1]),mode:state.mode};
  }else if(state.pending && (state.pending.slot!==Number(q[1])||/no echo|check your spelling/i.test(t))){
   state.pending=null;
  }
  return null;
 }
 if(!state.pending)return null;
 const scored=t.match(/“([^”\n]+)”\s*\+(10|15|30|60|85|100) PTS\b/);
 if(!scored)return null;
 const pending=state.pending;state.pending=null;
 if(pending.answer!==scored[1])return null;
 return {...pending,status:'accepted',points:Number(scored[2])};
})()
