// Shared by the guest driver, local dashboard and offline tests.
'use strict';
const Trials=(()=>{
 const words=['tonos','sonos','ronos','bonos','toros','tonas','tunos'];
 const plan=(number,slot)=>{
  const n=number-163,i=(slot-1+n)%7;
  return [i,i+1+n%6,i+1+(n+3)%6].map(j=>words[j%7]);
 };
 const explicit=r=>['no echo','check spelling','direct','accepted'].includes(r.status);
 const hit=r=>r.status==='accepted' && r.points===85 && !!r.answer &&
                     r.answer.toLowerCase()!==r.word.toLowerCase();
 function rank(rows,first=true){
  const unique=new Map();
  for(const row of rows){
   if(!explicit(row)||(first&&row.attempt!==1))continue;
   const k=[row.mode,row.slot,row.word].join('/');
   if(!unique.has(k))unique.set(k,row);
  }
  const items=Array.from(unique.values());
  return words.map((word,i)=>{
    const tests=items.filter(x=>x.word===word),hits=tests.filter(hit).length,n=tests.length;
    return {word,i,tests,hits,n,rate:n?hits/n:null};
  }).sort((a,b)=>(b.rate??-1)-(a.rate??-1)||b.n-a.n||a.i-b.i);
 }
 function snapshot(text){
  const q=text.match(/PROMPT ([1-7]) OF 7\n([^\n]{1,400})\n▼/);
  const pair=text.match(/“([a-zA-Z]{1,30})”\s*→\s*corrects to\s*“([^”\n]{1,180})”\s*submit again to confirm/i);
  const points=!q&&text.match(/“([^”\n]{1,180})”\s*\+(10|15|30|60|85|100) PTS\b/);
  const miss=text.match(/["“]([a-z]+)["”]: no echo\. try again/i);
  const home=text.includes('THE DAILY DIVE')&&text.match(/(?:^|\n)DIVE #(\d+)\s*(?:\n|$)/);
  return {home:home?+home[1]:0,slot:q?+q[1]:0,question:q?.[2],
   typed:pair?.[1].toLowerCase(),correction:pair?.[2],miss:miss?.[1].toLowerCase(),
   warning:/check your spelling\./i.test(text),scored:points?.[1],
   points:points?+points[2]:0,complete:/DIVE COMPLETE|THE CATCH/.test(text),
   clock: Number(text.match(/\n(\d{1,2})\s*\nDIVE\s*$/)?.[1]??25)};
 }
 function advance(s,o,now){
  const at=new Date(now).toISOString();
  if(s.done)return;
  if(!s.started){
   if(!o.home||!o.begin)return;
   if(o.home!==s.number){s.problem='Waiting for the correct Daily Dive.';return}
   if(o.sound)return 'mute';
   // Two separate polls. Native storage must commit the reservation before Begin.
   if(!s.reserved){s.reserved=true;s.at=at;return}
   s.started=true;s.slot=0;s.events=[];s.phase='next';s.problem='';return 'begin';
  }
  function finish(status,answer,points){
   const p=s.pending;
   if(!p)return;
   s.events.push({...p,mode:'Daily #'+s.number,status,...(answer?{answer,points}:{}),recorded:at});
   delete s.pending;s.phase='resolved';s.last=now;
  }
  if(o.points&&s.pending){
   const p=s.pending;
   if(s.phase==='confirm' && p.suggestion===o.scored)finish('accepted',o.scored,o.points);
   else if(s.phase==='sent'&&o.scored.toLowerCase()===p.word)finish('direct',o.scored,o.points);
   else finish('unknown');
  }
  if((o.descend||o.complete)&&!o.slot&&s.slot&&s.phase!=='next'){
   if(!s.transition){s.transition=now;return}
   if(now-s.transition<850)return;
   if(s.pending)finish('unknown');
   if(o.complete){
    s.done=true;s.phase='done';s.end=at;
    if(s.slot!==7)s.problem='Dive ended early.';
    return;
   }
   if(o.descend&&s.slot<7){s.phase='next';return 'descend'}
  }
  if(!o.slot || !o.field)return;
  if(o.slot===s.slot+1){
   if(s.pending)finish('unknown');
   s.transition=0;s.slot=o.slot;s.question=o.question;s.phase='ready';s.attempt=0;
  }
  if(o.slot!==s.slot||o.question!==s.question)return;
  if(s.phase==='ready'&&o.clock>=6){
   const word=plan(s.number,s.slot)[s.attempt++];
   s.pending={word,slot:s.slot,attempt:s.attempt,question:s.question};
   s.phase='filled';return 'fill';
  }
  const p=s.pending;
  if(!p||!o.submit)return;
  if(s.phase==='filled' && o.value===p.word && !o.warning&&!o.miss&&!o.typed && o.clock>=4){
   p.at=at;s.phase='sent';return 'submit';
  }
  if(s.phase!=='sent')return;
  if(o.typed===p.word&&o.correction===o.value && o.clock>=2){
   p.suggestion=o.correction;s.phase='confirm';return 'submit';
  }
  if(o.value===p.word && (o.miss===p.word||o.warning)){
   finish(o.warning?'check spelling':'no echo');
   if(s.attempt<3)s.phase='ready';
  }
 }
 return {words,plan,rank,explicit,hit,snapshot,advance};
})();
if(typeof module!=='undefined')module.exports=Trials;
