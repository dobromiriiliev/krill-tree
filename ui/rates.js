'use strict';
let daily={days:[],paused:false,installed:false};
const board={source:null,filter:null,word:'tonos',run:null,angle:1,paused:true};
function autoEvents(){
 return daily.days.flatMap(d=>d.events.map(e=>({...e,day:d.day})));
}
function baseline(){
 const count={};
 return observed.filter(x=>x.run>0).map(x=>{
  const id=x.run+'-'+x.slot;
  count[id]=(count[id]||0)+1;
  return {...x,attempt:count[id]};
 });
}
const dailyHelp='<h4>Daily Deep Cut rates</h4><p>The scheduled guest plays the new Daily Dive on this Mac. Each of seven words gets one first try, rotating by one prompt each day. After an explicit spelling warning or “no echo”, it tries up to two more words. Confirming a suggestion ends that prompt.</p><p>Hits require a different suggested spelling followed by 85 points for that answer. Divide hits by conclusive trials for each word. Direct answers, other scores and explicit misses count as trials. Unknown replies and unplayed prompts stay out. Ties favor larger samples. The 100-point tier is separate.</p><p>First tries give the fairest comparison. Follow-ups face harder prompts. The historical comparison uses three plays of Endless #1 and counts each word once per prompt. The manual recorder saves successes alone, so its results never enter the rate.</p><p>While you’re logged in, the helper checks locally every 15 minutes and starts at the first opportunity from 12:07 am Eastern. Krillion receives the guest guesses. The helper uses a separate WebKit profile and never retries a started dive. The Mac needs to be awake and online that day. Pause stops the helper, including a run in progress.</p>';
function dataForBoard(){
 const events=autoEvents(),source=board.source??(daily.days.length?'daily':'history');
 const first=(board.filter??(source==='daily'?'first':'all'))==='first';
 const rows=source==='daily'?events:baseline();
 const ranks=Trials.rank(rows,first);
 return {source,first,ranks,events,rows};
}
function rateTable({ranks,source,first,rows}){
 const history=source==='history',count=ranks.reduce((n,r)=>n+r.n,0);
 const dives=daily.days.filter(d=>d.events.some(Trials.explicit)).length;
 const summary=history?'7 prompts · Unique trials':count?quantity(dives,'dive')+' · '+quantity(count,'trial'):'Waiting for results';
 const lead=ranks[0];
 const selected=ranks.find(x=>x.word===board.word)??lead;
 const extra=first?Trials.rank(rows,false).flatMap(r=>r.tests.filter(x=>x.attempt>1&&Trials.hit(x)&&
    !ranks.find(t=>t.word===r.word).tests.some(t=>t.slot===x.slot&&t.mode===x.mode&&Trials.hit(t)))):[];
 const extraHits=extra.length;
 const top=extraHits>0?'<button data-act="sample" data-v="all" data-word="'+safe(extra[0].word)+'">See '+quantity(extraHits,'Deep Cut')+' on follow-ups</button>':lead.n&&lead.hits?(lead.n<7?'Small sample. Compare the trial counts.':'Only confirmed 85-point corrections count.'):count?'No confirmed Deep Cuts in this sample.':'Each word gets a different first prompt every day.';
 const sourceMenu=choice('source','calendar','Ranking sample',[['daily','Daily Dives'],['history','Endless #1']],source);
 const attempts=segments('sample',[['first','First tries'],['all','All attempts']],first?'first':'all','Trial order');
 return '<section class="card rates">'+panelBar('Word rankings','bars',sourceMenu)+
 '<div class="toolbar">'+attempts+'<i></i><span class="muted">'+summary+'</span></div>'+
 '<div class="ratecols colhead"><span>#</span><span>Word</span><span>Deep Cuts</span><span>Hits/trials</span><span>Rate</span></div>'+
 ranks.map((r,i)=>'<div class="rateitem"><button data-act="trialWord" data-word="'+r.word+'" aria-pressed="'+(selected===r)+'" class="ratecols"><span>'+(r.n?1+ranks.findIndex(a=>a.rate===r.rate&&a.n===r.n):'·')+'</span><strong>'+r.word.toUpperCase()+'</strong><span class="metercell"><span class="meter"><span style="width:'+100*(r.rate||0)+'%"></span></span></span><span>'+r.hits+' / '+r.n+'</span><b>'+(r.n?Number((100*r.rate).toFixed(1))+'%':'—')+'</b></button><button data-act="copyChecked" data-word="'+r.word+'" class="ib" title="Copy '+r.word+'" aria-label="Copy '+r.word+'">'+icon('copy',15)+'</button></div>').join('')+
 '<div class="ratefoot">'+top+' <button data-act="dailyHelp">Scoring rules</button></div></section>';
}
function landscape(){
 const current=daily.days.filter(d=>d.surface||d.events.length);
 const runs=[...current.map(d=>[d.number,'Daily #'+d.number]),[2,'Endless #1 · Replay'],[3,'Endless #1 · Auto'],[1,'Endless #1 · First run'],[0,'Daily #162']];
 const n=runs.some(x=>x[0]===board.run)?board.run:runs[0][0];
 const run=current.find(d=>d.number===n);
 const rows=run?run.events:observed.filter(r=>r.run===n);
 const scored=rows.filter(r=>r.points);
 const clip='soundings/'+n;
 const frames=run?.surface?'<img class="dailyframe" data-n="'+n+'" alt="Soundings 3D score surface">':run?'<div class="noscene">'+(run.running?'Recording scores…':scored.length?'3D render unavailable':'No awarded scores to plot')+'</div>':
 '<video playsinline muted loop preload="auto" poster="'+clip+'.png" src="'+clip+'.mp4" aria-label="Seven scores rendered as a rotating 3D surface"></video>';
 const control=run?run.surface?'<button data-act="angle" aria-label="Rotate the daily surface">'+icon('sync',15)+' Angle '+board.angle+' / 4</button>':'':'<button data-act="orbit">'+(board.paused?'Play':'Pause')+'</button>';
 const points=scored.reduce((sum,r)=>sum+r.points,0);
 const sceneMenu=choice('scene','calendar','View a recorded run',runs,n);
 return '<section class="soundcard">'+panelBar('Prompt scores','chart',sceneMenu)+
 '<div class="movie">'+frames+'</div><div class="movetools"><span>Soundings 3D <span class="scoreScope">· All attempts</span></span><i></i><strong>'+points+' pts · '+quantity(scored.filter(Trials.hit).length,'Deep Cut')+'</strong>'+control+'</div>'+
 '<div class="scores">'+Array.from({length:7},(_,i)=>{
   const x=scored.find(r=>r.slot===i+1);
   return '<button data-act="scoreProof" '+(x?'data-i="'+i+'" data-v="'+n+'" title="'+safe(x.word+' → '+x.answer)+'"':'disabled')+' class="'+(x&&Trials.hit(x)?'crest':'')+'"><small>Q'+(i+1)+'</small><strong>'+(x?.points??'—')+'</strong><span>'+safe(x?.answer??'')+'</span></button>';
 }).join('')+'</div></section>';
}
function historyPanel({ranks,source,rows,first}){
 const sel=ranks.find(x=>x.word===board.word),items=sel.tests.slice().sort((a,b)=>(b.day||'').localeCompare(a.day||'')||a.slot-b.slot);
 const unknown=rows.filter(r=>r.word===sel.word&&r.status==='unknown'&&(!first||r.attempt===1)).length;
 const title=sel.word.toUpperCase()+' · '+(source==='daily'?'Daily trials':'Endless #1');
 const info='<span class="unit">'+quantity(sel.n,'trial')+(unknown?' · '+unknown+' excluded':'')+'</span>';
 const labels='<div class="attemptlabels"><span>Dive / try</span><span>Prompt</span><span>Game response</span><span>Result</span><span></span></div>';
 return '<section class="card triallog">'+panelBar(title,'book',info+'<button class="raised jumpK" data-act="use" data-v="k" data-word="'+sel.word+'" title="Explore '+sel.word.toUpperCase()+' in K-means">'+pixel('chart')+' K-means '+icon('arrow',14)+'</button>')+'<div class="attempts">'+(items.length?labels+items.map(x=>'<button data-act="trialProof" data-i="'+sel.tests.indexOf(x)+'"><span>'+safe(x.mode)+' · Q'+x.slot+' · '+(x.attempt+([,'st','nd','rd'][x.attempt]||'th'))+'</span><span>'+safe(x.question)+'</span><b>'+safe(x.answer||(x.status==='no echo'?'No echo':'Spelling warning'))+'</b><strong class="'+(Trials.hit(x)?'hit':'')+'">'+(x.points?tier(x.points)+' · '+x.points:'Miss')+'</strong>'+icon('right',14)+'</button>').join(''):'<p class="muted">No measured attempts for this word and filter yet. An untested word has no rate.</p>')+'</div></section>';
}
function ratesPage(){
 const data=dataForBoard(),latest=daily.days[0];
 const running=latest?.running;
 const stateLabel=!daily.installed?'Daily tests off':daily.paused?'Tests paused':running?'Testing #'+latest.number:'Daily tests on';
 const statusLine=latest?(latest.done&&!latest.problem?'Daily #'+latest.number+' complete · '+latest.events.filter(Trials.explicit).length+' measured attempts':latest.problem||'Daily #'+latest.number+(latest.slot?' · prompt '+latest.slot+' of 7':' · opening…')):daily.installed?'Waiting for the next Daily Dive':'Optional · see setup in README';
 const help=data.source==='history'?'Endless #1 history. Daily results are separate.':'Only autocorrections worth 85 points count as hits.';
 return '<div class="rateheading"><div><h2>Deep Cut rates</h2><p>'+help+'</p></div><i></i>'+(state.d?wordTools():'')+'<div class="schedule">'+(daily.installed&&!daily.paused?pixel('point'):'')+'<div><b class="'+(daily.paused||!daily.installed?'off':'')+'">'+stateLabel+'</b><small>'+safe(statusLine)+'</small></div><button data-act="pause" '+(!daily.installed?'disabled':'')+'>'+(daily.paused?'Resume':'Pause')+'</button></div></div><div class="rategrid">'+rateTable(data)+landscape()+'</div>'+historyPanel(data)+'<div class="runfoot">Scheduled guest test · 12:07 am ET or the next available check. <button data-act="dailyHelp">How tests work</button></div>';
}
function startScene(){
 const video=$('.movie video'),image=$('.dailyframe');
 if(video){video.muted=true;if(!board.paused)video.play().catch(()=>{if(video.isConnected){board.paused=true;$('[data-act=orbit]').textContent='Play'}})}
 if(image)send('surface',{number:+image.dataset.n,angle:board.angle});
}
function showEvent(x){
 if(!x)return;
 if(x.status==='direct')return show('<h2>'+safe(x.answer)+'</h2><p>'+safe(x.question)+'</p><p>Direct answer · '+x.points+' points. No confirmed correction.</p>');
 const entries=joinedTests(),i=entries.findIndex(e=>e.mode===x.mode&&e.slot===x.slot&&e.word===x.word&&e.status===x.status&&e.answer===x.answer&&e.points===x.points);
 if(i>=0)evidenceAt(i,Math.max(0,entries[i].runs.findIndex(r=>x.run!=null?r.run===x.run:r.at===x.at)),!!x.receipt);
}
function trialProof(i){
 const r=dataForBoard().ranks.find(x=>x.word===board.word);
 showEvent(r.tests[i]);
}
function scoreProof(n,i){
 const rows=n<4?observed.filter(x=>x.run===n):daily.days.find(d=>d.number===n)?.events;
 showEvent(rows?.find(x=>x.slot===i+1&&x.points));
}
