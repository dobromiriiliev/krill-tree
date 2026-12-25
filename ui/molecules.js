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
function pathSet(r,day){
 let svg='<svg class="paths" viewBox="0 0 100 280" preserveAspectRatio="none" aria-hidden="true">';
 for(let j=0;j<7;j++){
  let h=r.hits[day*7+j];
  svg+='<path class="'+(deep(h)?'win':h?'other':'miss')+'" d="M0 140 C50 140 42 '+(20+40*j)+' 100 '+(20+40*j)+'"/>';
 }
 return svg+'</svg>'
}

function segments(action,options,value,label,style='tabs'){
 return '<div class="'+style+'" role="group" aria-label="'+safe(label)+'">'+options.map(([v,t])=>optionButton(action,v,t,value)).join('')+'</div>';
}
function dimensionSwitch(action,dimension){
 return segments(action,[[2,'2D'],[3,'3D']],dimension,'Chart dimension','dimensions');
}
