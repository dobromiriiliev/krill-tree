'use strict';
const icons = {
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
  sync:'<path d="M3.5 11a8.5 8.5 0 0 1 14.7-5L21 9M21 3v6h-6m5.5 4A8.5 8.5 0 0 1 5.8 18L3 15m0 6v-6h6"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v-.2"/>',
  search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
  tree:'<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M7 12h2q3 0 3-3V8q0-3 3-3h1m-4 4v7q0 3 3 3h1"/>',
  tune:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  crown:'<path d="m3 6 5 4 4-7 4 7 5-4-2.5 11h-13L3 6Zm3 14h12"/>',
  check:'<path d="m5 12 4 4L19 6"/>',plus:'<path d="M4 12h16M12 4v16"/>',
  bars:'<path d="M5 20v-7m7 7V4m7 16V9"/>'
};
function icon(name,size=18){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'}
const $=s=>document.querySelector(s);
const safe=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=n=>n.toLocaleString('en-US');
function date(d){return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}
function ib(name,act,label,disabled=false){return '<button type="button" class="ib" aria-label="'+safe(label)+'" title="'+safe(label)+'" data-act="'+act+'" '+(disabled?'disabled':'')+'>'+icon(name)+'</button>'}
const deep=h=>h&&h.p>=85&&!h.split;
const editLabel=h=>!h?'No match':h.split?'Tier tie':h.exact?'Exact':h.d===0?'Normalized':h.d+' edit'+(h.d===1?'':'s');
const tier=p=>({85:'Deep Cut',100:'One in a Krillion',60:'Rare',30:'Schooler',15:'Too Clever',10:'Plankton'}[p]);
function choice(kind,ico,label,opts,current){
 return '<label class="choice">'+icon(ico,16)+'<select aria-label="'+label+'" data-change="'+kind+'">'+opts.map(([v,t])=>'<option value="'+v+'" '+(v==current?'selected':'')+'>'+t+'</option>').join('')+'</select>'+icon('down',14)+'</label>'
}

// One palette and one control vocabulary for all diagrams.
const chartInk={ink:'#003366',muted:'#4e5a66',grid:'#b9c8d9',axis:'#7b8ea4',
 groups:['#165ea8','#00804b','#b84a00','#663399','#a43154','#916500'],miss:'#7b8ea4'};
function optionButton(act,value,label,current){
 return '<button data-act="'+act+'" data-v="'+safe(value)+'" aria-pressed="'+(value===current)+'">'+safe(label)+'</button>';
}
