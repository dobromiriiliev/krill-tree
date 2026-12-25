const colors=chartInk.groups;
const classOf=h=>!h?'miss':h.split?'split':!deep(h)?'low':h.d?'corrected':'direct';
const names={miss:'No match',split:'Mixed tie',low:'Lower tier',corrected:'Correction',direct:'Direct match'};
const budget=(d,r)=>r.word.length<5?0:d.strict||r.word.length<8?1:2;
function heatmap(d,r){
 const n=d.q.length/7;
 let rows='';
 for(let i=0;i<n;i++){
  let cells=r.hits.slice(i*7,i*7+7);
  rows+='<div class="heatrow '+(state.day===i?'chosen':'')+'"><button class="pickday" data-act="day" data-i="'+i+'">#'+d.q[i*7].day+'</button>';
  cells.forEach((h,j)=>{
   const type=classOf(h),ix=7*i+j;
   const desc='Dive '+d.q[ix].day+', Q'+(j+1)+' · '+(h?h.a+' · '+editLabel(h):'No match');
   rows+='<button data-act="rule" data-i="'+ix+'" class="cell '+type+'" aria-label="'+safe(desc)+'" title="'+safe(desc)+'">'+(deep(h)?h.d||'✓':h?h.split?'?':'·':'')+'</button>'
  });
  rows+='<b>'+cells.filter(deep).length+'</b></div>';
 }
 return '<section class="card map"><div class="title">'+pixel('bars')+'<h3>Deep Cut map</h3><i></i><span class="unit">'+r.deep+' / '+d.q.length+'</span></div><p>Choose a prompt to trace its rules.</p><div class="heatrows"><div class="heatrow label"><span>Dive</span>'+[1,2,3,4,5,6,7].map(i=>'<span>'+i+'</span>').join('')+'<span>Hits</span></div>'+rows+'</div><div class="key"><span class="corrected">1–2 edits</span><span class="direct">Direct</span><span class="low">Other / tie</span><span class="miss">Miss</span></div></section>';
}
// Unit-cost alignment makes the exact character edits inspectable.
function alignment(a,b){
 const m=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j));
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+Number(a[i-1]!==b[j-1]));
 let i=a.length,j=b.length,top='',bottom='';
 while(i||j){
  let x='·',y='·';
  if(i&&j&&m[i][j]===m[i-1][j-1]+Number(a[i-1]!==b[j-1])){x=a[--i];y=b[--j]}
  else if(i&&m[i][j]===m[i-1][j]+1)x=a[--i];else y=b[--j];
  const tile=z=>'<b class="'+(x===y?'equal':'diff')+'">'+safe(z)+'</b>';
  top=tile(x)+top;bottom=tile(y)+bottom;
 }
 return '<div class="alignment"><div>'+top+'</div><div>'+bottom+'</div></div>'
}
function decision(d,r,index){
 let h=r.hits[index],q=d.q[index],t=classOf(h),limit=budget(d,r);
 const counts={miss:0,split:0,low:0,corrected:0,direct:0};
 for(let x of r.hits)counts[classOf(x)]++;
 const rules=[
  ['Within '+limit+' edit'+(limit===1?'':'s')+'?', 'Require a reachable spelling.', 'miss', 'No match','Exclude'],
  ['Any closest answer worth 85+?', 'Prefer an exact spelling on a tie.', 'low','Lower tier','Exclude'],
  ['All closest answers worth 85+?', 'A mixed tie is uncertain.', 'split','Mixed tie','Exclude'],
  ['Is an edit required?', 'Use normalized letter distance.', 'direct','Direct match','Count once']
 ];
 let stopped=false,tree='';
 for(let [question,note,no,label,action] of rules){
  const reject=t===no,pass=!stopped&&!reject;
  tree+='<div class="fork '+(stopped?'ghost':reject?'stop':'pass')+'"><div class="rulebox"><b>'+question+'</b><small>'+note+'</small></div><div class="across"><span>No</span></div><button class="exit '+no+'" data-act="outcome" data-v="'+no+'" '+(!counts[no]?'disabled':'')+'><span>'+label+'<small>'+action+'</small></span><b>'+counts[no]+'</b></button><div class="downlink"><span>Yes</span></div></div>';
  stopped=stopped||reject;
 }
 let reason={miss:'No spelling is close enough. Exclude this prompt.',low:'The closest match scores below 85. Exclude this prompt.',split:'The nearest answers cross the 85-point threshold. Exclude this uncertain result.',direct:'The normalized spellings agree. Count this prompt once, with no typo correction.',corrected:'Every closest answer is worth at least 85 points. Count one predicted correction.'}[t];
 const hop=(dir,action,desc)=>ib(dir,action,desc);
 let opt=d.q.map((p,i)=>[i,'#'+p.day+' · Q'+p.slot]);
 return '<div class="grid rules"><section class="card flow"><div class="title">'+pixel('folder')+'<h3>Deontic rule tree</h3><i></i><span class="unit">'+d.q.length+' prompts</span></div><p>Follow the highlighted path. The numbers count prompts at each outcome.</p><div class="flowbody">'+tree+'<button class="last '+(stopped?'ghost':'')+'" data-act="outcome" data-v="corrected" '+(!counts.corrected?'disabled':'')+'><b>Count one correction</b><span>'+counts.corrected+'</span></button></div></section><section class="card evidence"><div class="title"><h3>Trace a prompt</h3><i></i></div><div class="nav">'+hop('left','prevq','Previous prompt')+choice('prompt','calendar','Prompt to trace',opt,index)+hop('right','nextq','Next prompt')+'</div><h4>'+safe(q.text)+'</h4>'+realForPrompt(r.word,q)+'<div class="unit">Model prediction</div><div class="pair"><b>'+r.word+'</b>'+icon('arrow')+'<b>'+safe(h?h.a:'No match')+'</b></div>'+
 (h?alignment(r.stem,h.stem)+'<div class="unit">'+editLabel(h)+' · '+tier(h.p)+' · '+h.p+' pts'+(h.tie>1?' · '+h.tie+' tied':'')+'</div>':'<div class="unit">'+fmt(q.size)+' published entries</div>')+
 '<p>'+(h&&r.stem!==r.word?'Classic drops the final s before comparing letters. ':'')+reason+'</p></section></div>';
}
function clusterPanel(d,r){
 const type=state.space, parents=type==='parents';
 const model=clusterModel(d,r,type,state.k,state.dimensions);state.model=model;
 const controls='<div class="spacebar">'+segments('space',[['leaves','Deep Cuts'],['parents','Parent words']],type,'Cluster input')+'<i></i>'+dimensionSwitch('dimension',state.dimensions)+'</div>';
 if(!model)return '<section class="card cloud">'+controls+'<div class="insufficient">K-means needs two distinct profiles. Choose a different word from Quick picks or switch to Parent words.</div></section>';
 const {groups,items,variance}=model;
 // Highlight the chosen spelling on entering Parent words.
 if(parents&&state.group==null){
  const i=items.findIndex(it=>it.name===r.word);
  if(i>=0){state.point=i;state.group=items[i].group}
 }
 const current=Math.min(groups.length-1,state.group??0);state.group=current;
 const sel=groups[current],focus=state.point!=null&&items[state.point]?.group===current?state.point:sel.closest;
 const focused=items[focus];
 const ext=[0,1].map(i=>Math.max(...items.map(p=>Math.abs(p.xy[i])),0.0001));
 const scale=Math.min(286/ext[0],149/ext[1]);
 const pt=xy=>[330+xy[0]*scale,182-xy[1]*scale];
 let lines='',dots='',centers='';
 for(let j=0;j<groups.length;j++){
  const g=groups[j],c=colors[j], [cx,cy]=pt(g.xy);
  for(const i of g.members){
   let a=items[i],[x,y]=pt(a.xy);
   if(current===j)lines+='<path d="M'+cx+' '+cy+' L'+x+' '+y+'" stroke="'+c+'" stroke-opacity=".21" fill="none"/>';
   let tip=a.name+' · '+a.size+(parents?' hits':' prompts');
   dots+='<circle role="button" class="point" tabindex="0" data-act="point" data-i="'+i+'" aria-label="'+safe(tip)+'" cx="'+x+'" cy="'+y+'" r="'+(focus===i?8:parents?4.2:6.7)+'" fill="'+c+'" opacity="'+(current===j?1:.64)+'" stroke="white" stroke-width="1.3"><title>'+safe(tip)+'</title></circle>';
  }
  centers+='<g role="button" tabindex="0" data-act="group" data-i="'+j+'" transform="translate('+cx+' '+cy+')" aria-label="Group '+(j+1)+'"><circle r="13" fill="'+c+'" stroke="white" stroke-width="3"/><text y="4.5" text-anchor="middle" fill="white" font-size="13" font-weight="700">'+(j+1)+'</text></g>';
 }
 const [fx,fy]=pt(focused.xy);
 const graphic=state.dimensions===3?orbitMarkup(focus):'<svg class="scatter" viewBox="0 0 660 364" role="group" aria-label="K-means clusters projected onto two principal components"><path d="M22 182H638 M330 14V350" stroke="#b9c8d9" stroke-dasharray="4 4"/><text x="618" y="175">PC1</text><text x="338" y="22">PC2</text>'+lines+dots+'<circle cx="'+fx+'" cy="'+fy+'" r="11" fill="none" stroke="'+colors[current]+'" stroke-width="1.6" pointer-events="none"/>'+centers+'</svg>';
 const legend=groups.map((g,j)=>'<button data-act="group" data-i="'+j+'" aria-pressed="'+(j===current)+'" style="--g:'+colors[j]+'"><u>'+(j+1)+'</u><span>'+safe(items[g.closest].name)+'</span><small>'+g.members.length+'</small></button>').join('');
 const members=sel.members.map(i=>'<button data-act="point" data-i="'+i+'" aria-pressed="'+(focus===i)+'">'+safe(items[i].name)+'</button>').join('');
 const detail=parents?'<div class="focusline"><b>'+safe(focused.name)+'</b><span>'+focused.size+' / '+d.q.length+' hits</span></div><button class="go" data-act="use" data-word="'+safe(focused.name)+'">Inspect this word '+icon('arrow',16)+'</button>':'<div class="focusline"><b>'+safe(focused.name)+'</b><span>'+focused.size+' prompt'+(focused.size>1?'s':'')+'</span></div><div class="memberlinks">'+focused.q.map(i=>'<button data-act="rule" data-i="'+i+'">#'+d.q[i].day+' · Q'+d.q[i].slot+' '+icon('arrow',14)+'</button>').join('')+'</div>';
 return '<div class="grid clusters"><section class="card cloud"><div class="title">'+pixel('chart')+'<h3>K-means clustering</h3><i></i><span class="unit">'+items.length+' '+(parents?'candidates':'unique spellings')+' · '+groups.length+' groups</span></div>'+controls+(groups.length<state.k?'<div class="note">Showing '+groups.length+' groups. This sample has only '+groups.length+' distinct profiles.</div>':'')+graphic+'<div class="plotkey"><span>Numbers mark group centers.</span><i></i><span>'+(state.dimensions===3?'Drag to rotate · ':'')+variance+'% of variance</span></div><p>'+(parents?'Nearby words tend to match the same prompts.':'Deep Cuts for “'+r.word+'”. Shared letter pairs bring spellings closer together.')+'</p></section><section class="card groups" style="--group:'+colors[current]+'"><div class="title"><h3>Groups</h3></div><p>Each group is named for its closest member.</p><div class="centers">'+legend+'</div><div class="focused">'+detail+'</div><div class="membertitle">Group '+(current+1)+' · '+sel.members.length+' members</div><div class="members">'+members+'</div></section></div><section class="card notes"><h3>How to read the clusters</h3><p>K-means assigns each point to the nearest average, then recomputes those averages until the groups settle. The names beside the plot show real '+(parents?'words':'answers')+' closest to those numeric centers. K controls how many groups to form, limited by distinct inputs. Principal component analysis (PCA) projects the data onto the two or three directions of greatest variation. In 3D the axes are PC1, PC2 and PC3. Drag to rotate or use the arrow keys. Positions can overlap. A low percentage means the chart leaves out much of the difference between points. The rule tree still decides which answers count.</p></section>'
}
