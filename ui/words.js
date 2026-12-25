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
function showWords(){
 const dlg=$('#popup');
 if(dlg.open)return;
 if(!state.d){notice(busy||'Refresh the archive to browse words.');return}
 const view=['tree','k','rules','rank'].includes(state.view)?state.view:'tree';
 picker={view,word:view===state.view?state.pick:state.d.rank[0],filter:'all'};
 const filters=[['all','All words'],['daily','Daily words'],['five','5 letters'],['long','8–10 letters']];
 const views=screens.filter(([v])=>['tree','k','rules','rank'].includes(v));
 dlg.classList.add('wordDialog');
 dlg.setAttribute('aria-labelledby','wordTitle');
 show('<h2 id="wordTitle">Word list<span id="wordContext"></span></h2>'+
  '<div class="finder"><label for="findWord">'+icon('search',16)+' Search</label>'+
  '<input type="search" id="findWord" placeholder="Find a word" autocomplete="off" autocorrect="off" spellcheck="false" aria-controls="wordRows">'+
  choice('wordFilter','tune','Filter words',filters,'all')+'</div>'+
  '<div class="destination"><b>Open in</b>'+segments('destination',views,view,'Open selected word in')+
  '<i></i><div id="pickerK" '+(view==='k'?'':'hidden')+'><b>K</b>'+
  choice('pickerCount','tune','Number of K-means groups',[2,3,4,5,6].map(n=>[n,n]),state.k)+'</div></div>'+
  '<div class="wordColumns"><span>Word</span><span>Estimated hits</span><span>Dives reached</span></div>'+
  '<div id="wordRows" role="group" aria-label="Word estimates"></div>'+
  '<div class="wordStatus"><strong id="wordCount" role="status"></strong><i></i><span>↑ ↓ to browse · Return to open · Esc to close</span></div>');
 renderChoices(true);$('#findWord').focus();
}
function renderChoices(initial=false){
 if(!$('#popup').open||!$('#wordRows'))return;
 const d=state.d, list=$('#wordRows'),size=d.q.length;
 $('#wordContext').textContent=quantity(size/7,'dive')+' · '+(d.strict?'Strict':'Classic');
 const rows=filterChoices(wordChoices(d,Trials.words,state.pick),$('#findWord').value,picker.filter,Trials.words);
 $('#wordCount').textContent=quantity(rows.length,'word');
 const current=initial&&rows.find(r=>r.word===picker.word)||rows[0];
 list.innerHTML=rows.map(r=>'<button class="wordRow" data-act="openWord" data-word="'+safe(r.word)+
  '" tabindex="'+(r===current?'0':'-1')+'"><strong>'+safe(r.word)+'</strong>'+
  '<span><span class="meter" aria-hidden="true"><span style="width:'+100*r.hits/size+'%"></span></span>'+
  '<span aria-label="'+r.hits+' estimated hits out of '+size+'">'+r.hits+' / '+size+'</span></span>'+
  '<span>'+r.days+' / '+size/7+icon('right',15)+'</span></button>').join('')||
  '<p class="insufficient">No words match. Try fewer letters or choose All words.</p>';
 list.scrollTop=0;
 if(current)list.querySelector('[tabindex="0"]').scrollIntoView({block:'center'});
}
function wordKeys(e){
 if(!$('#popup').open||!$('#wordRows'))return;
 const search=e.target.id==='findWord',row=e.target.closest('.wordRow');
 if(!search&&!row)return;
 const here=$('.wordRow[tabindex="0"]');
 if(!here)return;
 if(search&&e.key==='Enter'){e.preventDefault();here.click();return}
 if(!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 const next=search?here:e.key==='ArrowUp'?here.previousElementSibling:here.nextElementSibling;
 if(next){here.tabIndex=-1;next.tabIndex=0;next.focus();next.scrollIntoView({block:'nearest'})}
 else if(e.key==='ArrowUp')$('#findWord').focus();
}
if(typeof module!=='undefined')module.exports={wordChoices,filterChoices};
