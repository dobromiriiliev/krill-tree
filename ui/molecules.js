function rankRow(d,w,i,pick,classic=false){
 let r=d.words[w], active=w===pick;
 return '<button class="row '+(active?'active':'')+'" data-act="pick" data-word="'+w+'" aria-pressed="'+active+'">'+(classic?'':'<span class="pos">'+(i+1)+'</span>')+'<strong>'+w+'</strong><span class="track"><span style="width:'+r.deep/d.q.length*100+'%"></span></span><b>'+r.deep+'</b></button>'
}
function barDays(d,r,day){
 let n=d.q.length/7, result='';
 for(let i=n-1;i>=0;i--){
  let hits=r.hits.slice(i*7,i*7+7).filter(deep).length, q=d.q[i*7], label=date(q.date)+' · '+hits+' of 7';
  result+='<button data-act="day" data-i="'+i+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(day===i)+'"><span style="height:'+(hits/7*100)+'%"></span></button>';
 }
 return '<div class="spark"><div class="bars">'+result+'</div><div class="endpoints"><span>'+date(d.q.at(-1).date)+'</span><span>'+(n>1?date(d.q[0].date):'')+'</span></div></div>'
}
function branchRow(d,r,i){
 const h=r.hits[i], q=d.q[i], status=deep(h)?'win':h?'other':'miss';
 return '<button data-act="prompt" data-i="'+i+'" class="leaf '+status+'" title="'+safe(q.text)+'"><span class="node"></span><span class="slot">0'+q.slot+'</span><strong>'+safe(h?h.a:'No match')+'</strong><span class="dist">'+(h?editLabel(h):'—')+'</span>'+icon('right',15)+'</button>'
}
// Match tree elbows follow the 40-pixel spacing of the seven leaves.
function pathSet(){
 const branches=Array.from({length:7},(_,i)=>'M32 '+(20+i*40)+'H100').join(' ');
 return '<svg class="paths" viewBox="0 0 100 280" preserveAspectRatio="none" aria-hidden="true"><path d="M0 140H32 M32 20V260 '+branches+'"/></svg>';
}

function panelBar(label,symbol,tools=''){
 return '<div class="title">'+pixel(symbol)+'<h3>'+safe(label)+'</h3><i></i>'+tools+'</div>';
}
function quantity(n,noun){
 return fmt(n)+' '+noun+(n===1?'':'s');
}
function segments(action,options,value,label,style='tabs'){
 return '<div class="'+style+'" role="group" aria-label="'+safe(label)+'">'+options.map(([v,t])=>optionButton(action,v,t,value)).join('')+'</div>';
}
function dimensionSwitch(action,dimension){
 return segments(action,[[2,'2D'],[3,'3D']],dimension,'Chart dimension','dimensions');
}

// Share the same word and K across the four archive views.
function exploreBar(word,view){
 const quick=segments('quickWord',Trials.words.map(w=>[w,w.toUpperCase()]),word,'Daily word shortcuts','tabs dailyPicks');
 const actual=view==='k'?state.model?.groups.length:null;
 const kButtons=[2,3,4,5,6].map(n=>'<button data-act="clusterCount" data-v="'+n+
  '" aria-label="K-means with '+n+' groups" title="Open K-means with '+n+' groups" aria-pressed="'+
  (n===actual)+'">'+n+'</button>').join('');
 return '<div class="exploreBar"><b>Quick picks</b>'+quick+'<i></i>'+
   '<b>K-means</b><div class="tabs kPicks" role="group" aria-label="Number of K-means groups">'+kButtons+'</div></div>';
}
