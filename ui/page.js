const state={d:null,m:null,pick:'',day:0,filter:'rank',more:false,view:'rates',dimensions:3,tree3:false,k:3,group:0,point:null,space:'leaves',index:0,draft:null};
let busy='',lastNotice,delay,waiting='';
const send=(op,fields={})=>window.webkit.messageHandlers.krill.postMessage({op,...fields});
function status(){
 const s=$('#status');
 if(s)s.textContent=busy||(state.d?(state.m.warning?'Saved results':'Analyzed locally'):'');
 document.body.classList.toggle('busy',!!busy);
 document.querySelectorAll('[data-change=range],[data-change=mode],[data-act=refresh]').forEach(x=>x.disabled=!!busy);
}
function draw(){
 const finding=document.activeElement?.id==='findTest',cursor=$('#findTest')?.selectionStart;
 const old=$('#typed'),textFocus=old&&document.activeElement===old;
 const start=old?.selectionStart,end=old?.selectionEnd;
 $('#page').innerHTML=state.d||state.view==='rates'||state.view==='verified'?dashboard(state):loading();
 if(!old&&$('#typed')){$('#typed').focus({preventScroll:true});$('#typed').select()}
 if(textFocus&&$('#typed')){$('#typed').focus({preventScroll:true});$('#typed').setSelectionRange(start,end)}
 if(finding&&$('#findTest')){$('#findTest').focus();$('#findTest').setSelectionRange(cursor,cursor)}
 fitWord();status();draftStatus();startScene();startOrbit()
}
function draftStatus(){
 if(!$('#typed'))return;
 const blank=state.draft==='',pending=!blank&&state.draft!=null&&state.draft!==state.pick;
 document.querySelectorAll('[data-act=play],[data-act=copy]').forEach(b=>b.disabled=blank||pending);
 document.querySelector('.wordbox').classList.toggle('empty',blank);
 document.querySelector('.wordbox').classList.toggle('pending',pending);
 if(blank||pending)$('#hint').textContent=blank?'Enter 1–10 English letters':busy?'Waiting for the archive…':'Checking spellings…';
}
function fitWord(){
 const h=$('.bigword h2'),v=$('.root strong');
 for(const el of [h,v].filter(Boolean)){
  el.style.fontSize='';el.style.whiteSpace='nowrap';
  const max=el===h?$('.hero').clientWidth-($('.spark')?.offsetWidth||0)-115:el.parentElement.clientWidth-12;
  if(el.scrollWidth>max)el.style.fontSize=Math.max(12,Math.floor(parseFloat(getComputedStyle(el).fontSize)*max/el.scrollWidth))+'px'
 }
}
window.addEventListener('resize',fitWord);
function previewQuestion(e){
 const node=e.target.closest('.leaf');
 if(!node)return;
 const q=state.d.q[+node.dataset.i];
 $('#number').textContent='Q'+q.slot;$('#prompt').textContent=q.text;
}
document.addEventListener('pointerover',previewQuestion);document.addEventListener('focusin',previewQuestion);
function notice(msg){
 const t=$('#toast');t.textContent=msg;t.classList.add('open');
 clearTimeout(lastNotice);lastNotice=setTimeout(()=>t.classList.remove('open'),2600);
}
function show(html){const dia=$('#popup');dia.innerHTML=ib('close','close','Close')+html;dia.showModal();dia.scrollTop=0}
function showMethod(){if(!$('#popup').open)show(methodology())}
function resetGroup(){state.group=null;state.point=null}
function openWord(word,view){
 if(!state.d){notice(busy||'Refresh the archive to explore words.');return}
 clearTimeout(delay);waiting='';state.view=view;
 if(state.d.words[word]){choose(word);return}
 state.draft=word;draw();predict();
}
function choose(word,keepParent=false){
 if(!keepParent)state.parent=null;
 clearTimeout(delay);waiting='';state.pick=word;state.draft=null;resetGroup();draw();
}
function predict(){
 let w=state.draft;
 if(!w||busy||w===waiting)return;
 if(state.d.words[w]){choose(w);return}
 waiting=w;send('test',{word:w});
}
document.addEventListener('pointerdown',e=>{
 if(e.target.id==='typed'&&document.activeElement!==e.target){
  e.preventDefault();e.target.focus({preventScroll:true});e.target.select();
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='findWord'){renderChoices();return}
 if(e.target.id==='findTest'){live.find=e.target.value;$('#verifiedrows').innerHTML=checkedRows();return}
 if(e.target.id!=='typed')return;
 let w=e.target.value.toLowerCase().replace(/[^a-z]/g,'').slice(0,10);
 if(w!==e.target.value)e.target.value=w;
 state.draft=w;waiting='';clearTimeout(delay);draftStatus();
 if(w)delay=setTimeout(predict,155);
});
document.addEventListener('keydown',e=>{
 wordKeys(e);
 if(e.target.id==='typed'&&e.key==='Enter'){e.preventDefault();predict();return}
 if(['Enter',' '].includes(e.key)&&e.target.matches('svg [role=button]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
function receive(event,value){
 if(event==='parent')return parentReceived(value);
 if(event==='daily'){daily=value;if(['rates','verified'].includes(state.view))draw();return}
 if(event==='surface'){
  const img=$('.dailyframe');if(img&&value.number===+img.dataset.n&&value.angle===board.angle){
   if(value.src)img.src='data:image/jpeg;base64,'+value.src;else img.replaceWith('Surface unavailable')
  }
  return
 }
 if(event==='records'){captured=value;if(state.view==='verified')draw();return}
 if(event==='busy'){busy=value;status();return}
 if(event==='copied'){notice('Copied '+value);return}
 if(event==='tested'){
  if(value.word!==waiting||state.draft!==value.word)return;
  state.d.words[value.word]=value;choose(value.word);return
 }
 busy='';waiting='';
 if(event==='data'){
  let d=value.report,m=value.meta;
  const same=state.d && state.d.strict===d.strict && state.m.limit===m.limit && state.d.q[0].day===d.q[0].day && d.rows===state.d.rows && d.tested===state.d.tested;
  if(!same){
   const custom=state.d&&state.pick!==state.d.rank[0]&&state.draft==null?state.pick:null;
   if(custom&&!d.words[custom])state.draft=custom;
   state.pick=custom&&d.words[custom]?custom:d.rank[0];state.day=0;state.index=0;state.filter='rank';state.more=false;resetGroup()
  }else if(!d.words[state.pick])d.words[state.pick]=state.d.words[state.pick];
  state.d=d;state.m=m;
  const active=state.parent;
  if(!same){
   state.parent=null;
   renderChoices(true);
  }
  draw();
  if(state.pendingParent?.retry)requestParent(state.pendingParent.targets);
  else if(!same&&active&&state.view==='tree'&&!$('#wordRows'))requestParent(state.targets);
  if(state.draft&&!state.pendingParent)delay=setTimeout(predict,70);
 }else if(event==='error'){
  if(state.pendingParent?.retry){state.pendingParent=null;if($('#solveParent'))syncSelection()}
  if(state.d||state.view==='rates'||state.view==='verified'){draw();notice(value)}
  else{$('#page').innerHTML=loading(value);document.body.classList.remove('busy')}
 }
}
document.addEventListener('click',e=>{
 if(e.target===$('#popup')){const rect=e.target.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)e.target.close()}
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,word,i,v}=b.dataset;
 switch(act){
  case 'sample':board.filter=v;if(word)board.word=word;draw();return;
  case 'trialWord':board.word=word;draw();return;
  case 'trialProof':return trialProof(+i);
  case 'scoreProof':return scoreProof(+v,+i);
  case 'dailyHelp':return show('<h2>How the tests work</h2>'+dailyHelp);
  case 'pause':return send('pause',{value:!daily.paused});
  case 'angle':board.angle=board.angle%4+1;draw();return;
  case 'orbit':{
    const video=$('.movie video');board.paused=!board.paused;
    if(board.paused)video.pause();else video.play().catch(()=>{});
    b.textContent=board.paused?'Play':'Pause';return;
  }
  case 'treeDim':state.tree3=v==='3';draw();return;
  case 'dimension':state.dimensions=+v;draw();return;
  case 'leader':live.mode='all';live.find=word;live.outcome='all';draw();return;
  case 'seeWord':live.mode='all';live.find=state.pick;live.outcome='all';state.view='verified';draw();return;
  case 'record':return recorderInfo();
  case 'openGuest':$('#popup').close();send('record');return;
  case 'proof':return evidenceAt(+i,Number(b.dataset.j||0),v==='score');
  case 'copyChecked':return send('copy',{word});
  case 'outcomeFilter':live.outcome=v;draw();return;
  case 'method':return showMethod();
  case 'close':return $('#popup').close();
  case 'refresh':return send('refresh');
  case 'play':case 'copy':return send(act,{word:state.pick});
  case 'tab':state.filter=v;state.more=false;return choose(state.d[v][0]||state.pick);
  case 'more':state.more=!state.more;break;
  case 'pick':return choose(word);
  case 'words':return showWords();
  case 'findParent':return showWords('multi');
  case 'bestCuts':return showWords('best');
  case 'pickerMode':return pickerMode(v);
  case 'toggleTarget':return toggleTarget(word);
  case 'clearTargets':state.pendingParent=null;picker.targets.clear();syncSelection();$('#findWord').focus();return;
  case 'example':{
   state.pendingParent=null;picker.targets=new Set(['toro','toho','togo']);
   $('#findWord').value='';picker.filter='answers';$('[data-change=wordFilter]').value='answers';
   renderChoices();return;
  }
  case 'solveParent':return requestParent(picker.targets);
  case 'diveTree':state.parent=null;draw();return;
  case 'edge':{
   state.edge=+i;
   const y=$('.treePane').scrollTop;
   draw();$('.treePane').scrollTop=y;$('[data-act=edge][data-i="'+i+'"]').focus({preventScroll:true});return;
  }
  case 'edgeEvidence':{
   const info=branchInfo(state.parent.edges[state.edge],state.parent.root,joinedTests());
   if(info.row)showEvent(info.row);
   return;
  }
  case 'showCut':
   if($('#popup').open)$('#popup').close();
   live.mode='all';live.find=word;live.outcome='top';state.view='verified';window.scrollTo(0,0);draw();return;
  case 'destination':
   picker.view=v;$('#pickerK').hidden=v!=='k';
   for(const btn of document.querySelectorAll('[data-act=destination]'))btn.setAttribute('aria-pressed',btn===b);
   return;
  case 'openWord':
   if(picker.mode==='multi')return toggleTarget(word);
   if(picker.mode==='best')picker.view='tree';
   else if(picker.view==='k')state.k=+$('[data-change=pickerCount]').value;
   $('#popup').close();window.scrollTo(0,0);
   openWord(word,picker.view);$('#typed').focus({preventScroll:true});$('#typed').select();return;
  case 'quickWord':
   openWord(v,state.view);$('[data-act=quickWord][data-v="'+v+'"]').focus({preventScroll:true});return;
  case 'use':window.scrollTo(0,0);return openWord(word,v||'tree');
  case 'clusterCount':
   state.k=+v;state.view='k';resetGroup();
   if(state.draft==='')state.draft=null;
   draw();$('[data-act=clusterCount][data-v="'+v+'"]').focus({preventScroll:true});return;
  case 'older':state.day++;state.index=7*state.day;break;
  case 'newer':state.day--;state.index=7*state.day;break;
  case 'day':state.day=+i;state.index=7*state.day;state.view='tree';break;
  case 'view':if(!state.d&&v!=='verified'&&v!=='rates'){notice('Waiting for the answer archive');return}if(v==='verified'){live.find='';live.mode='all';live.outcome='accepted'}state.view=v;break;
  case 'rule':case 'prompt':state.index=+i;state.view='rules';break;
  case 'outcome':{
   let hits=state.d.words[state.pick].hits;
   for(let j=1;j<=hits.length;j++){let at=(state.index+j)%hits.length;if(classOf(hits[at])===v){state.index=at;break}}
   break;
  }
  case 'prevq':case 'nextq':state.index=(state.index+(act==='prevq'?-1:1)+state.d.q.length)%state.d.q.length;break;
  case 'space':state.space=v;resetGroup();break;
  case 'group':state.group=+i;state.point=null;break;
  case 'point':state.point=+i;state.group=state.model.items[state.point].group;break;
 }
 state.day=Math.floor(state.index/7);draw();
});
document.addEventListener('change',e=>{
 const el=e.target;if(!el.dataset.change)return;
 switch(el.dataset.change){
 case 'source':board.source=el.value;board.filter=null;board.word='tonos';board.run=el.value==='history'?2:null;draw();return;
 case 'scene':board.run=+el.value;board.angle=1;draw();return;
 case 'liveMode':live.mode=el.value;draw();return;
 case 'day':state.day=+el.value;state.index=7*state.day;break;
 case 'prompt':state.index=+el.value;state.day=Math.floor(state.index/7);break;
 case 'pickerCount':return;
 case 'wordFilter':picker.filter=el.value;renderChoices();return;
 default:return send('select',{limit:+$('[data-change=range]').value,strict:!!+$('[data-change=mode]').value});
 }
 draw()
});
$('#popup').addEventListener('close',()=>{
 const dlg=$('#popup');
 if(dlg.open)return;
 if(dlg.classList.contains('wordDialog'))state.pendingParent=null;
 dlg.classList.remove('evidenceDialog','wordDialog');dlg.removeAttribute('aria-labelledby');dlg.replaceChildren();
});
draw();send('start');
