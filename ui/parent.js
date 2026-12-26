'use strict';
// Match one answer label to one target. Avoid deriving partial words from titles.
function targetLabel(label){
 const text=String(label||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 return /^[a-z]{1,12}$/.test(text)?text:'';
}
function rankedCuts(d){
 return d.deepCuts.filter(x=>x.hits>0).sort((a,b)=>b.hits-a.hits||b.days-a.days||
  a.word.length-b.word.length||a.word.localeCompare(b.word));
}
function recordedCuts(records){
 const counts=new Map();
 for(const row of records){
  if(row.status!=='accepted'||row.points!==85||!row.answer||row.answer.toLowerCase()===row.word.toLowerCase())continue;
  if(!counts.has(row.word))counts.set(row.word,new Set());
  counts.get(row.word).add(row.mode+'/'+row.slot);
 }
 return [...counts].map(([word,qs])=>({word,hits:qs.size})).sort((a,b)=>b.hits-a.hits||a.word.localeCompare(b.word));
}
function answerOptions(d,records){
 const words=new Map();
 for(const row of records){
  const w=targetLabel(row.answer);
  if(w&&row.status==='accepted'&&row.points===85&&!words.has(w))words.set(w,{word:w,source:'Recorded',from:row.word});
 }
 for(const r of rankedCuts(d))for(const w of r.answers||[]){
  if(!words.has(w))words.set(w,{word:w,source:'Archive',from:r.word});
 }
 for(const r of Object.values(d.words))for(const h of r.hits){
  if(!h||h.p!==85||h.tie!==1||!h.d)continue;
  const w=targetLabel(h.a);
  if(w&&!words.has(w))words.set(w,{word:w,source:'Archive',from:r.word});
 }
 return [...words.values()].sort((a,b)=>Number(b.source==='Recorded')-Number(a.source==='Recorded')||a.word.localeCompare(b.word));
}
function recordedPairs(targets,records){
 const items=[];
 for(const row of records){
  const w=targetLabel(row.answer);
  if(row.status==='accepted'&&w&&targets.has(w)&&/^[a-z]{1,10}$/.test(row.word)&&row.word!==w)items.push([row.word,w]);
 }
 return items;
}
let parentRequest=0;
function requestParent(words){
 const targets=new Set(words);
 if(targets.size<2)return;
 const id=++parentRequest;
 state.pendingParent={id,targets};
 const go=$('#solveParent');
 if(go){go.textContent='Finding parent…';go.disabled=true}
 send('parent',{id,words:[...targets],seen:recordedPairs(targets,joinedTests())});
}
function parentReceived({id,answer,retry}){
 const pending=state.pendingParent;
 if(!pending||id!==pending.id)return;
 state.pendingParent=null;
 if(retry){
  if(busy){state.pendingParent={...pending,retry:true};return}
  if($('#solveParent')){syncSelection();$('#picksInfo').textContent='Refresh the archive and try again.'}
  else notice('Refresh the archive and try again.');
  return;
 }
 if(!answer?.root){
  if($('#solveParent')){syncSelection();$('#picksInfo').textContent='No reachable target. Try longer words or Classic.'}
  else{state.parent=null;draw();notice('No reachable target. Try longer words or Classic.')}
  return;
 }
 if($('#wordRows'))$('#popup').close();
 state.targets=[...pending.targets];state.parent=answer;state.edge=0;
 const r=answer.root;
 state.d.words[r.word]=r;state.view='tree';
 window.scrollTo(0,0);choose(r.word,true);
}
function branchInfo(edge,r,records){
 const row=records.find(x=>x.status==='accepted'&&x.word===r.word&&targetLabel(x.answer)===edge.word);
 const matches=h=>h&&h.d>0&&targetLabel(h.a)===edge.word&&h.tie===1;
 let q=r.hits.findIndex(h=>matches(h)&&h.p===85);
 if(q<0)q=r.hits.findIndex(matches);
 if(row)return {kind:'verified',label:'Recorded · '+row.points+' pts',row};
 if(!edge.fits)return {kind:'outside',label:edge.distance?'Out of range':'Same stem'};
 if(q>=0)return {kind:'predicted',label:'Predicted · '+r.hits[q].p+' pts',q};
 return {kind:'spelling',label:'Spelling only'};
}
function parentBranch(edge,info,i){
 return '<button class="targetBranch '+info.kind+'" data-act="edge" data-i="'+i+'" aria-pressed="'+(i===state.edge)+'">'+
  '<strong>'+safe(edge.word)+'</strong><span>'+quantity(edge.distance,'edit')+'</span><b>'+info.label+'</b>'+icon('right',14)+'</button>';
}
function edgeDetails(d,edge,info,r){
 const stem=d.strict?edge.word:edge.word.replace(/^(.{2,}[^s])s$/,'$1');
 let message,action='';
 if(info.row){
  const x=info.row;
  message=safe(x.mode)+' · Q'+x.slot+' · '+safe(x.question);
  action='<button class="link" data-act="edgeEvidence">Show game result '+icon('arrow',14)+'</button>';
 }else if(info.q!=null){
  const q=d.q[info.q];
  message='Dive #'+q.day+' · Q'+q.slot+' · '+safe(q.text);
  action='<button class="link" data-act="rule" data-i="'+info.q+'">Show scoring rules '+icon('arrow',14)+'</button>';
 }else if(edge.fits)message='Within the spelling limit. No unique matching correction in these prompts or your recorded games.';
 else message=edge.distance?'Beyond the '+budget(d,r)+'-edit limit. Try removing this target.':'Both spellings have the same stem, so this would be a direct match.';
 return '<div class="branchInfo"><div><b>'+safe(r.stem)+' → '+safe(stem)+'</b>'+alignment(r.stem,stem)+
  (r.stem!==r.word||stem!==edge.word?'<small>Classic drops a final s.</small>':'')+'</div>'+
  '<div><b>'+info.label+'</b><p>'+message+'</p>'+action+'</div></div>';
}
function parentTree(d,p){
 const r=p.root,n=p.edges.length,partial=p.count<n;
 const records=joinedTests(),links=p.edges.map(e=>branchInfo(e,r,records)),idx=state.edge;
 const heading=partial?'Closest partial match':'Shared parent';
 const caption=partial?'No single word reaches all '+n+' targets. Showing the closest match for '+p.count+'.':
   p.recorded===n?'All '+n+' corrections were recorded on individual prompts.':
   'All targets fit the model or have a recorded correction. Krillion decides the answer for each prompt.';
 const rows=p.edges.map((e,i)=>parentBranch(e,links[i],i)).join('');
 return '<div class="grid familyGrid"><section class="card family">'+panelBar(heading,'folder',
  '<button class="raised" data-act="findParent">Edit selection…</button><button class="raised" data-act="diveTree">View dive</button>')+
  '<div class="familySummary '+(partial?'partial':'')+'" role="status"><b>'+p.count+' / '+n+' reached · '+p.recorded+' recorded</b><span>'+caption+'</span></div>'+
  '<div class="treePane"><div class="branchRoot"><div><small>Type this word</small><strong>'+safe(r.word)+'</strong>'+
  '<button class="link" data-act="copy">'+icon('copy',14)+' Copy</button></div></div><div class="targetRows" role="group" aria-label="Selected targets">'+rows+'</div></div>'+
  edgeDetails(d,p.edges[idx],links[idx],r)+'</section>'+cutPanel(d)+'</div>';
}
function cutPanel(d){
 const records=recordedCuts(joinedTests()).filter(x=>x.word.length<=10).slice(0,4);
 const suggested=rankedCuts(d).slice(0,6);
 return '<section class="card cutPanel">'+panelBar('Best Deep Cuts','bars','<button class="raised" data-act="bestCuts">Full list…</button>')+
  '<h4>Recorded · 85 points</h4>'+records.map(x=>'<button class="cutLink" data-act="showCut" data-word="'+safe(x.word)+'"><b>'+safe(x.word.toUpperCase())+'</b><span>'+quantity(x.hits,'prompt')+'</span>'+icon('right',14)+'</button>').join('')+
  '<h4>Predicted · '+quantity(d.q.length,'prompt')+'</h4>'+
  suggested.map(x=>'<button class="cutLink" data-act="use" data-word="'+x.word+'"><b>'+x.word+'</b><span>'+x.hits+' / '+d.q.length+'</span>'+icon('right',14)+'</button>').join('')+
  '<div class="note">Estimates count unique 85-point corrections only. Ties and direct answers are excluded.</div></section>';
}
if(typeof module!=='undefined')module.exports={rankedCuts,recordedCuts,branchInfo,answerOptions,targetLabel,recordedPairs};
