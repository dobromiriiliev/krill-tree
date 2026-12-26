'use strict';
// A candidate can have full details or just its cached per-prompt hit mask.
// Keep this comparison local. Game trials never enter the estimates.
function wordChoices(d,dailyWords,pick){
 const choices=new Map();
 for(const [word,mask] of d.profiles){
  let hits=0,days=0;
  for(let i=0;i<mask.length;i+=7){
   const n=mask.slice(i,i+7).split('1').length-1;
   hits+=n;if(n)days++;
  }
  choices.set(word,{word,hits,days});
 }
 const words=[...d.rank,...d.five,...d.longer,...d.combo.map(c=>c.word),...dailyWords,'james',pick];
 for(const word of words){
  const r=d.words[word];
  if(r)choices.set(word,{word,hits:r.deep,days:r.days});
 }
 // Modern WebKit preserves archive order when two candidates tie.
 return [...choices.values()].sort((a,b)=>b.hits-a.hits||b.days-a.days);
}
function filterChoices(rows,text,filter,dailyWords){
 const query=text.trim().toLowerCase();
 return rows.filter(({word})=>word.includes(query)&&(filter==='all'||
   (filter==='daily'&&dailyWords.includes(word))||(filter==='five'&&word.length===5)||
   (filter==='long'&&word.length>=8&&word.length<=10)));
}

let picker;
function showWords(mode='single'){
 const dlg=$('#popup');
 if(dlg.open)return;
 if(!state.d){notice(busy||'Refresh the archive to browse words.');return}
 const view=['tree','k','rules','rank'].includes(state.view)?state.view:'tree';
 picker={mode,view,word:view===state.view?state.pick:state.d.rank[0],filter:'all',targets:new Set(state.targets||[])};
 dlg.classList.add('wordDialog');dlg.setAttribute('aria-labelledby','wordTitle');
 show('<h2 id="wordTitle">Word list<span id="wordContext"></span></h2>'+
  segments('pickerMode',[['single','Open a word'],['multi','Find parent'],['best','Best Deep Cuts']],mode,'Word list mode','tabs pickerModes')+
  '<div class="finder"><label for="findWord">'+icon('search',16)+' Search</label>'+
  '<input type="search" id="findWord" placeholder="Find a word" autocomplete="off" autocorrect="off" spellcheck="false" aria-controls="wordRows">'+
  '<span id="wordFilterBox"></span></div><div id="listTools"></div>'+
  '<div class="wordColumns"></div><div id="wordRows" role="group" aria-label="Words"></div>'+
  '<div id="selection"></div><div class="wordStatus"><strong id="wordCount" role="status"></strong><i></i><span id="listTip"></span></div>');
 pickerMode(mode);
}
function pickerMode(mode){
 picker.mode=mode;picker.filter='all';
 const multi=mode==='multi',best=mode==='best';
 state.pendingParent=null;
 const filters=[['all','All words'],['daily','Daily words'],['five','5 letters'],['long','8–10 letters']];
 if(multi)filters.splice(1,0,['answers','Deep Cut answers']);
 for(const btn of document.querySelectorAll('.pickerModes button'))btn.setAttribute('aria-pressed',btn.dataset.v===mode);
 $('#wordFilterBox').innerHTML=choice('wordFilter','tune','Filter words',filters,'all');
 $('#findWord').value='';
 $('#findWord').placeholder=multi?'Search or enter a target':'Find a word';
 $('#selection').replaceChildren();
 const views=screens.filter(([v])=>['tree','k','rules','rank'].includes(v));
 $('#listTools').innerHTML=multi?
  '<div class="pickHelp">Check two or more targets.<i></i><button class="link" data-act="example">Try Toro, Toho &amp; Togo</button></div>':
  best?'<div class="pickHelp">Predicted 85-point corrections only. Ties and direct answers are excluded.</div>'+
    '<div class="proven"><b>Recorded 85s</b>'+recordedCuts(joinedTests()).slice(0,5).map(x=>'<button data-act="showCut" class="link" data-word="'+safe(x.word)+'">'+safe(x.word.toUpperCase())+' ('+x.hits+')</button>').join('')+'</div>':
  '<div class="destination"><b>Open in</b>'+segments('destination',views,picker.view,'Open selected word in')+
  '<i></i><div id="pickerK" '+(picker.view==='k'?'':'hidden')+'><b>K</b>'+
  choice('pickerCount','tune','Number of K-means groups',[2,3,4,5,6].map(n=>[n,n]),state.k)+'</div></div>';
 $('#listTip').textContent=multi?'Space to select · ⌘Return to find parent · Esc to close':'↑ ↓ to browse · Return to open · Esc to close';
 renderChoices(true);$('#findWord').focus();
}
function renderChoices(initial=false){
 if(!$('#popup').open||!$('#wordRows'))return;
 const d=state.d,list=$('#wordRows'),size=d.q.length,multi=picker.mode==='multi',best=picker.mode==='best';
 const text=$('#findWord').value,query=text.trim().toLowerCase(),answers=picker.filter==='answers';
 $('#wordContext').textContent=quantity(size/7,'dive')+' · '+(d.strict?'Strict':'Classic');
 let rows=best?rankedCuts(d):wordChoices(d,Trials.words,state.pick);
 if(multi){
  const extra=answerOptions(d,joinedTests()),used=new Set(rows.map(r=>r.word));
  rows=answers?extra:[...rows,...extra.filter(x=>!used.has(x.word))];
 }
 rows=filterChoices(rows,text,answers?'all':picker.filter,Trials.words);
 if(multi&&/^[a-z]{1,12}$/.test(query)&&!rows.some(w=>w.word===query))
  rows.unshift({word:query,source:'Add typed target'});
 $('.wordColumns').innerHTML='<span>Word</span><span>'+(answers?'Source':multi?'Source or estimated hits':best?'Predicted 85s':'Estimated 85+ hits')+'</span><span>'+(answers?'Parent word':multi?'From / dives':'Dives reached')+'</span>';
 $('#wordCount').textContent=quantity(rows.length,'word');
 const current=initial&&!multi&&!best&&rows.find(r=>r.word===picker.word)||rows[0];
 list.innerHTML=rows.map(r=>{
  const cell=r.source?safe(r.source):'<span class="meter" aria-hidden="true"><span style="width:'+100*r.hits/size+'%"></span></span>'+
    '<span aria-label="'+r.hits+' estimated hits out of '+size+'">'+r.hits+' / '+size+'</span>';
  return '<button class="wordRow" data-act="openWord" data-word="'+safe(r.word)+'" '+
   (multi?'role="checkbox" aria-checked="'+picker.targets.has(r.word)+'" ':'')+
   'tabindex="'+(r===current?'0':'-1')+'"><strong>'+(multi?'<span class="checkMark" aria-hidden="true">'+icon('check',13)+'</span>':'')+safe(r.word)+'</strong>'+
   '<span>'+cell+'</span><span>'+(r.source?safe(r.from||'Custom'):r.days+' / '+size/7)+(multi?'':icon('right',15))+'</span></button>';
 }).join('')||'<p class="insufficient">No words match. Try fewer letters or choose All words.</p>';
 list.scrollTop=0;
 if(current)list.querySelector('[tabindex="0"]').scrollIntoView({block:'center'});
 if(multi)syncSelection();
}
function syncSelection(){
 const words=[...picker.targets];
 for(const btn of document.querySelectorAll('.wordRow'))btn.setAttribute('aria-checked',picker.targets.has(btn.dataset.word));
 $('#selection').innerHTML='<div class="picksTray">'+words.map(w=>'<button class="raised" data-act="toggleTarget" data-word="'+safe(w)+'" aria-label="Remove '+safe(w)+'">'+safe(w)+icon('close',12)+'</button>').join('')+'</div>'+
 '<div class="pickActions"><strong id="picksInfo" role="status">'+words.length+' selected</strong>'+
 (words.length?'<button class="link" data-act="clearTargets">Clear</button>':'')+
 '<i></i><button class="go" id="solveParent" data-act="solveParent" '+(words.length<2?'disabled':'')+'>'+icon('tree',16)+' Find parent</button></div>';
 $('.picksTray').scrollTop=$('.picksTray').scrollHeight;
}
function toggleTarget(word){
 state.pendingParent=null;
 if(picker.targets.has(word))picker.targets.delete(word);
 else picker.targets.add(word);
 syncSelection();
}
function wordKeys(e){
 if(!$('#popup').open||!$('#wordRows'))return;
 if(picker.mode==='multi'&&e.metaKey&&e.key==='Enter'){e.preventDefault();$('#solveParent').click();return}
 const search=e.target.id==='findWord',row=e.target.closest('.wordRow');
 if(!search&&!row)return;
 const here=$('.wordRow[tabindex="0"]');
 if(!here)return;
 if(search&&e.key==='Enter'){e.preventDefault();here.click();if(picker.mode==='multi')$('#findWord').select();return}
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const next=search?here:e.key==='ArrowUp'?here.previousElementSibling:here.nextElementSibling;
 if(next){here.tabIndex=-1;next.tabIndex=0;next.focus();next.scrollIntoView({block:'nearest'})}
 else if(e.key==='ArrowUp')$('#findWord').focus();
}
if(typeof module!=='undefined')module.exports={wordChoices,filterChoices};
