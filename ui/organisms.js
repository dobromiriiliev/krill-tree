const screens=[['rates','Deep Cut rates'],['verified','Verified'],['tree','Match tree'],
 ['k','K-means'],['rules','Rule tree'],['rank','Rankings']];

function header(view,description=''){
 const current=screens.find(([id])=>id===view)?.[1]||'Loading';
 const tabs=screens.map(([id,name])=>optionButton('view',id,name,view)).join('');
 return '<header id="masthead"><div class="brand">'+pixel('krill',32)+'<h1>Krill Tree</h1></div>'+
   '<nav class="views" aria-label="Views">'+tabs+'</nav>'+
   '<div class="utility"><button class="raised browseWords" data-act="words" aria-haspopup="dialog" aria-keyshortcuts="Meta+L" title="Browse words (⌘L)">'+icon('search',14)+'Word list</button><button data-act="refresh" title="Refresh the answer archive (⌘R)">Refresh</button>'+
   '<button data-act="method" title="How Krill Tree works">Help</button></div></header>'+
   '<div class="strip"><span>Krill Tree &nbsp; &gt; &nbsp; <b>'+current+'</b></span><i></i><span>'+safe(description)+'</span></div>';
}
function wordTools(){
 return '<div class="wordTools"><button class="raised" data-act="findParent">'+icon('tree',15)+' Find parent…</button><button class="raised" data-act="bestCuts">'+icon('bars',15)+' Best Deep Cuts</button></div>';
}
function toolbar(d,m){
 let opts=[[0,'Latest '+m.available+' dives'],...[7,3,1].filter(n=>n<m.available).map(n=>[n,n===1?'Latest dive':'Last '+n+' dives'])];
 return '<div class="tools"><b>Archive</b>'+choice('range','calendar','Dives to analyze',opts,m.limit)+'<b>Spelling model</b>'+choice('mode','tune','Typo model',[[0,'Classic'],[1,'Strict']],+d.strict)+'<i></i><span id="status" role="status"></span>'+wordTools()+'</div>'
}
function hero(d,r,day){
 let best=r.word===d.rank[0], n=d.q.length, hits=r.deep;
 let tag=best?'Top parent':d.five[0]===r.word?'Top five-letter parent':'Selected parent';
 return '<section class="hero"><div><div class="eyebrow">'+icon(best?'crown':'tree',16)+tag+'</div><div class="bigword"><h2>'+r.word+'</h2>'+ib('copy','copy','Copy '+r.word)+'</div><div class="summary"><b>'+hits+' of '+n+'</b> prompts with a predicted Deep Cut</div><div class="subsummary">'+r.days+' of '+n/7+(n===7?' dive':' dives')+' reached · '+(r.deep-r.direct)+' via typo correction</div></div>'+barDays(d,r,day)+'</section>'
}
function graph(d,r,day){
 let first=d.q[day*7],matches=r.hits.slice(day*7,day*7+7).filter(deep).length, n=d.q.length/7;
 let opt=Array.from({length:n},(_,i)=>[i,'#'+d.q[i*7].day+' · '+date(d.q[i*7].date)]);
 return '<section class="graph"><div class="title">'+pixel('folder')+'<h3>Match tree</h3><i></i><div class="nav">'+ib('left','older','Older dive',day===n-1)+choice('day','calendar','Browse a dive',opt,day)+ib('right','newer','Newer dive',!day)+'</div>'+dimensionSwitch('treeDim',state.tree3?3:2)+'</div>'+(state.tree3?orbitMarkup(0,true):'<div class="canvas"><div class="root"><div><strong>'+r.word+'</strong><span>'+matches+' of 7 hits</span></div></div>'+pathSet(r,day)+'<div class="leaves">'+Array.from({length:7},(_,j)=>branchRow(d,r,day*7+j)).join('')+'</div></div>')+'<div class="legend"><span>Deep Cut or better</span><span>Other tier or tie</span><span>Miss</span><i></i><em>Q1–Q7</em></div><div class="question"><b id="number">Q1</b><span id="prompt">'+safe(first.text)+'</span></div></section>'
}
function ranking(d,pick,filter,more){
 let cand=d[filter],len=more?cand.length:6;
 return '<section class="card ranking"><div class="title">'+pixel('bars')+'<h3>Top parents</h3><i></i><span class="unit">Deep Cuts</span></div>'+segments('tab',[['rank','All'],['five','5 letters'],['longer','8–10 letters']],filter,'Candidate length')+cand.slice(0,len).map((w,i)=>rankRow(d,w,i,pick)).join('')+(cand.length>6?'<button data-act="more" class="more">'+(more?'Show fewer':'Show all '+cand.length)+icon(more?'left':'down',14)+'</button>':'')+'<div class="classics"><div class="title"><h3>The classics</h3><i></i><span class="unit">Same '+d.q.length+' prompts</span></div>'+['bonos','ronos','sonos','james'].map((w,i)=>rankRow(d,w,i,pick,true)).join('')+'</div></section>'
}
function backup(d){
 const gain=d.combo.reduce((acc,w)=>acc+w.gain,0);
 if(!gain)return '';
 return '<section class="card backup"><div><h3>Backup words</h3><span>Combined coverage</span></div><div class="chain">'+d.combo.map((o,i)=>'<button data-act="pick" data-word="'+o.word+'">'+o.word+' <b>'+(i?'+':'')+o.gain+'</b></button>').join(icon('arrow',16))+'</div><i></i><div class="total"><strong>'+gain+' / '+d.q.length+'</strong><span>predicted hits</span></div></section>'
}
function promptDetail(d,r,i){
 const q=d.q[i],h=r.hits[i];
 let reason='';
 if(h){
  reason='<div class="pair"><b>'+r.word+'</b>'+icon('arrow',22)+'<b>'+safe(h.a)+'</b></div><p><strong>'+tier(h.p)+' · '+h.p+' pts</strong> <span> / '+editLabel(h)+'</span></p>';
  if(!h.exact)reason+='<p>The model compares <strong>'+r.stem+'</strong> with <strong>'+safe(h.stem)+'</strong>. '+(deep(h)?'This counts once toward coverage.':'This does not count toward Deep Cut coverage.')+'</p>';
  if(h.tie>1)reason+='<p>'+h.tie+' equally close answers. '+(h.split?'The tiers disagree, so this prompt is excluded.':'The game could choose a different answer.')+' The example shown uses the lowest tied score, then player count and alphabetical order.</p>';
 }else reason='<p>No published spelling fell within this word’s edit limit. A private alias could still produce a match in the game.</p>';
 return '<div class="eyebrow">Dive #'+q.day+' · Prompt '+q.slot+' · '+fmt(q.size)+' answers</div><h2>'+safe(q.text)+'</h2>'+reason;
}
function methodology(){return '<h2>How Krill Tree works</h2>'+dailyHelp+'<h4>Verified results</h4><p>These come from scored corrections in guest games at krillion.io. Select a row to see the response and score. The 85+ filter includes Deep Cuts and One in a Krillion. Repeated checks of the same outcome share a row. The Record a test window saves scored corrections only. The initial tests also include misses.</p><h4>Find a shared parent</h4><p>Open Word list → Find parent and check at least two words. You can also type a missing target. Each branch shows an actual correction, an archive prediction, a spelling possibility or a miss. The search favors covering every target, then recorded corrections, the shortest worst branch and the fewest edits in total. A parent must differ from every target. The same stem by itself does not count as a correction.</p><h4>Best Deep Cuts</h4><p>The forecasts count prompts with a single nearest 85-point answer that needs an edit. Select a recorded word to see its game results. Rankings and the dive map also include direct answers, safe ties and 100-point answers.</p><h4>Local estimates</h4><p>Use Word list (⌘L) to search estimates or select a Daily word from Quick picks. In Match tree, type one word to update the local estimate. The numbered K-means buttons open the chart with your chosen number of groups. Copy &amp; open Krillion opens the official website separately. Paste your word in its answer box and press Return. Only Krillion can decide what it autocorrects.</p><h4>Rule tree</h4><p>Each parent is one spelling you could type. In 3D, higher branches represent higher tiers. Drag to rotate and hover to see an answer. The branches show its nearest published answers for each prompt. Hover over a branch to read the question or select it to inspect the match. A blue marker means every closest answer scores at least 85 points. Ties with lower tiers are excluded.</p>'+
 '<h4>Two ways to estimate autocorrect</h4><p><b>Classic</b> ignores a final s on words of four or more letters, except ss. It allows one letter change for 5–7 typed letters and two for 8–10. <b>Strict</b> keeps the s and allows just one change for 5–10 letters. Shorter guesses require a normalized match.</p>'+
 '<p>One change inserts, deletes or replaces a letter. We fold accents, ignore punctuation, spaces and an initial “the”, and skip numeric or unsupported spellings. An exact spelling wins a normalized tie.</p>'+
 '<h4>Finding a parent</h4><p>A prefix tree searches short spellings, including invented ones. For longer words the app explores answer spellings, shared neighbors and edits of the leaders. It ranks by distinct Deep Cut prompts, then dives reached, then fewest total edits. Backup words add new prompts from the top 1,000 candidates.</p>'+
 '<p>This is an estimate on the selected dives. Longer spellings use a guided search. The live game can change its rules and has aliases missing from the archive.</p>'+
 '<h4>How K-means works</h4><p>Deep Cuts uses unique normalized examples, one representative per matching prompt before deduplication. We count adjacent letter pairs with start and end markers and scale each vector to unit length. Parent words uses binary prompt coverage for the top 160 candidates, up to 35 from each length filter, four classics and your word. Duplicate words are removed.</p><p>Ten deterministic K-means++ starts compete on total squared distance in the original feature space. PCA projects the winning result onto two or three axes for display. Clustering describes the results. The ranking still comes from edit distance and prompt coverage.</p><h4>Local data</h4><p>The app checks for up to 30 recent complete Daily Dives on launch, after the Eastern date changes and every three hours while open. The archive model runs locally. The scheduled tester sends its seven candidate spellings to Krillion in a separate guest game. Typing in the explorer stays local.</p>'+
 '<p class="sources"><a href="https://krillionanswers.top/krillion-answer-finder">Answer archive</a> · <a href="https://krillion.io/faq">Krillion FAQ</a> · <a href="https://parv.bearblog.dev/krillion/">Typo research</a></p>'}
