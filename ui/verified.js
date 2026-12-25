'use strict';
let captured=[];
const live={mode:'all',outcome:'accepted',find:''};
function joinedTests(){
 const found=new Map();
 for(const row of observed.concat(captured,autoEvents().filter(r=>Trials.explicit(r)&&r.status!=='direct'))){
  const key=JSON.stringify([row.mode,row.slot,row.question,row.word,row.status,row.answer,row.points]);
  if(!found.has(key))found.set(key,{...row,runs:[]});
  found.get(key).runs.push(row)
 }
 return Array.from(found.values()).sort((a,b)=>(b.points||0)-(a.points||0)||a.word.localeCompare(b.word)||a.slot-b.slot)
}
function checkedOverview(){
 const items=joinedTests(),modes=[...new Set(items.map(x=>x.mode))];
 const matched=items.filter(x=>x.status==='accepted');
 const winners=new Map();
 for(const x of matched)if(x.points>=85){
  if(!winners.has(x.word))winners.set(x.word,new Set());
  winners.get(x.word).add(x.mode+' #'+x.slot)
 }
 const top=[...winners].sort((a,b)=>b[1].size-a[1].size)[0];
 const checks=items.reduce((a,x)=>a+x.runs.length,0);
 return '<section class="verified"><div class="verifiedhead"><div><div class="eye">'+icon('check',16)+' SCORED IN KRILLION</div><h2>Verified answers</h2><p>'+matched.length+' distinct matches from '+checks+' attempts, including replays. <button class="leader" data-act="leader" data-word="'+safe(top[0])+'">'+safe(top[0].toUpperCase())+' scored 85+ on '+top[1].size+' prompts '+icon('arrow',14)+'</button></p></div><button class="livecheck" data-act="record">'+icon('plus',17)+' Record a test</button></div>'+
 '<div class="card ledger"><div class="filters"><div class="tabs">'+[['accepted','Scored'],['top','85+ pts'],['failed','Misses'],['all','All']].map(([v,t])=>'<button data-act="outcomeFilter" data-v="'+v+'" aria-pressed="'+(v===live.outcome)+'">'+t+'</button>').join('')+'</div><i></i>'+choice('liveMode','calendar','Live test mode',[['all','All dives'],...modes.map(m=>[m,m])],live.mode)+'<label class="livefind">'+icon('search',16)+'<input id="findTest" spellcheck="false" autocomplete="off" aria-label="Find a word, correction or prompt" placeholder="Search words, prompts" value="'+safe(live.find)+'"></label></div><div id="verifiedrows">'+checkedRows()+'</div></div>'+
 '<div class="verificationNote"><b>What counts as verified?</b> Krillion must offer a correction and award points for that same answer. Each result is specific to the prompt and date. A spelling warning earns no points. Repeat attempts with the same outcome share one row. The bundled examples use short topic labels. Automatic tests save the game’s replies as text. Select a row for evidence.</div></section>'
}
function checkedRows(){
 const items=joinedTests(),q=live.find.trim().toLowerCase();
 const show=x=>(live.mode==='all'||x.mode===live.mode)&&(!q||[x.word,x.answer,x.question,x.mode].some(t=>t?.toLowerCase().includes(q)));
 const included=items.filter(show);
 let rows='',shown=0;
 items.forEach((r,i)=>{
  if(!show(r))return;
  if(live.outcome==='top'&&!(r.points>=85)||live.outcome==='accepted'&&!r.points||live.outcome==='failed'&&r.points)return;
  shown++;const title=r.question.replace(/^Name (a |an |one )?/i,'');
  const badge=r.points?'<span class="award t'+r.points+'">'+tier(r.points)+'</span>':'<span class="warntext">'+(r.status==='no echo'?'No echo':'Spelling warning')+'</span>';
  rows+='<div class="proofrow"><button data-act="proof" data-i="'+i+'"><span class="original">'+safe(r.word)+'</span>'+icon('arrow',15)+'<strong>'+safe(r.answer||'No correction')+'</strong><span class="promptLabel" title="'+safe(r.question)+'"><strong>'+safe(title.charAt(0).toUpperCase()+title.slice(1))+'</strong><small>'+safe(r.mode)+' · Q'+r.slot+' · '+safe(r.day||r.at.slice(0,10))+'</small></span>'+badge+'<b class="num">'+(r.points||'—')+'</b><span class="seen">'+r.runs.length+'×</span>'+icon('right',15)+'</button><button class="ib" title="Copy '+safe(r.word)+'" aria-label="Copy '+safe(r.word)+'" data-act="copyChecked" data-word="'+safe(r.word)+'">'+icon('copy',16)+'</button></div>';
 });
 let sum=included.filter(x=>x.points).length;
 return '<div class="tally">'+shown+' shown · '+sum+' scored · '+(included.length-sum)+' missed'+'<i></i><span>Choose a row for the game result</span></div><div class="columnLabels"><span>Typed</span><span></span><span>Game result</span><span>Prompt &amp; dive</span><span>Tier / status</span><span>Pts</span><span>Runs</span></div>'+(rows||'<div class="insufficient">No recorded tests match these filters.</div>');
}
function evidenceAt(i,j=0,award=false){
 const item=joinedTests()[i],x=item.runs[j],question=safe(x.question),dateStr=safe(x.day||x.at.slice(0,10));
 let buttons=item.runs.map((r,k)=>'<button data-act="proof" data-i="'+i+'" data-j="'+k+'" aria-pressed="'+(k===j)+'">Run '+(k+1)+'</button>').join('');
 const score=x.points?tier(x.points)+' · '+x.points+' pts':x.status==='no echo'?'No echo':'Check your spelling';
 let stage=x.proof?'<div class="switcher"><button data-act="proof" data-j="'+j+'" data-i="'+i+'" aria-pressed="'+!award+'">'+(x.points?'Correction':'Game response')+'</button>'+(x.points?'<button data-act="proof" data-i="'+i+'" data-j="'+j+'" data-v="score" aria-pressed="'+award+'">Awarded score</button>':'')+'</div>':'';
 let img=award?x.receipt:x.proof;
 const d=state.d;
 const idx=d?.q.findIndex(q=>('Daily #'+q.day)===x.mode&&q.slot===x.slot);
 const predicted=idx>=0&&d.words[x.word]?d.words[x.word].hits[idx]:undefined;
 const compare=predicted===undefined?'':'<div class="compareLine">'+(d.strict?'Strict':'Classic')+' model estimate · '+(predicted?safe(predicted.a)+' · '+predicted.p+' pts':'No match')+'</div>';
 const evidence=x.run!=null?'<p>Historical guest run · '+safe(x.mode)+' · prompt '+x.slot+(x.attempt?' · attempt '+x.attempt:'')+'. Topic labels are abbreviated.</p>':img?'<img class="gameproof" src="proof/'+img+'.webp" alt="Guest gameplay screen for '+safe(x.word)+'">':'<p>Recorded from the official guest window'+(x.attempt?' · attempt '+x.attempt+' · '+safe(new Date(x.at).toLocaleString()):'')+'.</p>';
 const data='<div class="eyebrow">'+safe(x.mode)+' · Q'+x.slot+' · '+dateStr+'</div><h2>'+question+'</h2><div class="actual"><strong>'+safe(x.word)+'</strong>'+icon('arrow',16)+'<b>'+safe(x.answer||'No correction')+'</b><i></i><b>'+score+'</b></div>'+compare+'<div class="proofcontrols">'+stage+'<i></i>'+(item.runs.length>1?'<div class="switcher">'+buttons+'</div>':'')+'</div>'+evidence;
 const popup=$('#popup');popup.classList.add('evidenceDialog');
 popup.innerHTML=ib('close','close','Close')+data;if(!popup.open)popup.showModal();popup.scrollTop=0
}
function verifiedNote(word){
 const rows=joinedTests().filter(r=>r.word===word),scored=rows.filter(r=>r.points);
 if(!rows.length)return '<button data-act="seeWord" class="realCompare">No live checks for this word yet '+icon('arrow',14)+'</button>';
 return '<button data-act="seeWord" class="realCompare">'+icon('check',16)+' In Krillion · '+scored.length+' of '+rows.length+' word and prompt pairs scored · '+scored.filter(r=>r.points>=85).length+' at 85+ '+icon('arrow',14)+'</button>'
}
function recorderInfo(){
 show('<h2>Record a live test</h2><p>Play a Daily Dive in a separate Krillion guest window. Type a word and confirm the suggestion to see its score.</p><p>Krill Tree records a result only when the same corrected answer appears on a scored screen. It saves the word, prompt, date, correction and points locally. It does not take screenshots of your sessions.</p><p>Opening the window does not start the clock. Playing uses this guest window’s daily attempt. Krillion receives any answers you submit. Your regular browser profile is separate.</p><button data-act="openGuest" class="go">Open guest window '+icon('arrow',16)+'</button>')
}

function realForPrompt(word,q){
 const i=joinedTests().findIndex(r=>r.mode==='Daily #'+q.day&&r.slot===q.slot&&r.word===word);
 if(i===-1)return '';
 const seen=joinedTests()[i];
 return '<button data-act="proof" data-i="'+i+'" class="realCompare">'+icon('check',16)+' Actual · '+(seen.points?safe(seen.answer)+' · '+seen.points+' pts':seen.status==='no echo'?'No echo':'Check your spelling')+' '+icon('arrow',14)+'</button>'
}
