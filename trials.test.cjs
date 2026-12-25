const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const T=require('./ui/trials.js');
for(let day=163;day<205;day++){
 const plans=Array.from({length:7},(_,i)=>T.plan(day,i+1));
 assert.equal(new Set(plans.map(p=>p[0])).size,7);
 for(const p of plans)assert.equal(new Set(p).size,3);
}
const data=vm.runInNewContext(fs.readFileSync(__dirname+'/ui/ledger.js','utf8')+';ledger');
let history=T.rank(data.filter(x=>x.run>0),false);
assert.deepEqual([history[0].word,history[0].hits,history[0].n],['tonos',3,7]);
let s={number:163,events:[]},time=Date.now();
function feed(obs,action){
 const got=T.advance(s,obs,time+=520);
 assert.equal(got,action,'unexpected action in '+s.phase);
}
feed({home:162,begin:true});
assert.equal(s.reserved,undefined);
feed({home:163,begin:true,sound:true},'mute');
feed({home:163,begin:true});
assert(s.reserved&&!s.started);
feed({home:163,begin:true},'begin');
for(let slot=1;slot<=7;slot++){
 const common={slot,field:true,question:'Test '+slot,clock:17,submit:true};
 for(let n=1;n<=(slot===2?3:1);n++){
  feed(common,'fill');
  const word=T.plan(163,slot)[n-1];
  assert.equal(s.pending.word,word);
  feed({...common,value:word,warning:true});
  feed({...common,value:word},'submit');
  feed({...common,value:word});
  if(slot===2){
   feed({...common,value:word,...(n===1?{miss:word}:{warning:true})});
  }else if(slot===3)feed({points:85,scored:word.toUpperCase()});
  else if(slot!==6){
   feed({...common,typed:word,correction:'Example',value:'Example'},'submit');
   feed({...common,typed:word,correction:'Example',value:'Example'});
   feed({points:slot===4?100:85,scored:slot===5?'Mismatch':'Example'});
  }
 }
 const next=slot<7?{descend:true}:{complete:true};
 feed(next);feed(next);feed(next,slot<7?'descend':undefined);
}
assert(s.done);
assert.deepEqual(s.events.map(r=>r.status),['accepted','no echo','check spelling','check spelling','direct','accepted','unknown','unknown','accepted']);
assert.equal(T.rank(s.events).reduce((n,r)=>n+r.n,0),5);
assert.equal(T.rank(s.events,false).reduce((n,r)=>n+r.n,0),7);
assert.equal(T.rank(s.events,false).reduce((n,r)=>n+r.hits,0),2);
assert.equal(T.rank([])[0].rate,null);
console.log('Guest start, rotation, confirmation, 3-miss advance, unknowns, 85 vs 100, first tries and replay deduplication passed.');
const records=vm.runInNewContext(['ledger','endless'].map(f=>fs.readFileSync(__dirname+'/ui/'+f+'.js','utf8')).join('\n')+';observed');
const measured=records.filter(x=>x.run===3);
assert.equal(measured.length,15);
assert.equal(measured.filter(T.hit).length,4);
assert.deepEqual(Array.from(measured.filter(T.hit),r=>r.answer),['Tina','Toro','Tune','Togo']);
for(const r of measured){
 assert.equal(r.word,T.plan(164,r.slot)[r.attempt-1]);
 assert.equal(r.answer,r.suggestion);
}
assert.deepEqual(T.rank(records.filter(x=>x.run>0),false).map(x=>[x.word,x.hits,x.n]),[
 ['tonas',1,2],['tonos',3,7],['tunos',1,3],['sonos',0,4],['bonos',0,4],['ronos',0,2],['toros',0,2]]);
console.log('All 15 live automatic replies and combined Endless rates passed.');
