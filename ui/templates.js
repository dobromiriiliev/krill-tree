function dashboard({d,m,pick,day,filter,more,view,index,draft}){
 const r=d?.words[pick],limit=r?budget(d,r):0;
 let alert=m?.warning||m?.lag?'<div class="warn">'+safe(m.warning||'')+' Latest saved dive is '+date(d.q[0].date)+'.</div>':'';
 const nav='<nav class="views">'+[['rates','Deep Cut rates'],['verified','Verified'],['tree','Match tree'],['k','K-means'],['rules','Rule tree'],['rank','Rankings']].map(([v,name])=>'<button data-act="view" data-v="'+v+'" aria-pressed="'+(view===v)+'">'+(v==='verified'?icon('check',16):'')+name+'</button>').join('')+'<i></i><span class="unit">'+(view==='rates'||view==='verified'?'Official game results':'Local estimates · '+limit+' edit'+(limit===1?'':'s')+' allowed')+'</span></nav>';
 if(view==='rates')return header()+'<div class="wrap content">'+nav+ratesPage()+'</div>';
 if(view==='verified')return header()+'<div class="wrap content">'+nav+checkedOverview()+'</div>';
 const chooser='<section class="card wordbox"><div class="entry"><label for="typed">Word</label><div><input type="text" id="typed" value="'+safe(draft??pick)+'" placeholder="Enter a word" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="10" aria-describedby="hint">'+ib('copy','copy','Copy '+pick)+'</div><div id="hint">'+(pick===d.rank[0]?'Top estimate for these dives':'<button data-act="pick" data-word="'+d.rank[0]+'">Use top word · '+d.rank[0]+'</button>')+'</div></div><div class="metrics"><div><b>'+r.deep+'<small> / '+d.q.length+'</small></b><span>Est. hits</span></div><div><b>'+(r.deep-r.direct)+'</b><span>Via autocorrect</span></div><div><b>'+r.days+'<small> / '+d.q.length/7+'</small></b><span>Dives reached</span></div></div><div class="handoff"><button data-act="play">'+icon('copy',16)+' Copy &amp; open Krillion '+icon('arrow',16)+'</button><span>Paste in the game to test.</span></div></section>';
 let body;
 if(view==='k')body=clusterPanel(d,r);
 else if(view==='rules')body=decision(d,r,index);
 else if(view==='rank')body='<div class="grid rankings"><div><div class="card">'+hero(d,r,day)+'</div>'+heatmap(d,r)+'</div>'+ranking(d,pick,filter,more)+'</div>'+backup(d);
 else body='<div class="grid overview"><article class="card">'+graph(d,r,day)+'</article>'+heatmap(d,r)+'</div>'+backup(d);
 return header()+'<div class="wrap content">'+nav+toolbar(d,m)+alert+chooser+'<div class="emptyhelp">Type a word to see possible corrections, or <button data-act="pick" data-word="'+d.rank[0]+'">use '+d.rank[0]+'</button>.</div>'+verifiedNote(pick)+'<div id="results">'+body+'</div><footer>'+fmt(d.tested)+' candidate words · '+fmt(d.rows)+' answer entries · '+date(d.q.at(-1).date)+' – '+date(d.q[0].date)+', '+d.q[0].date.slice(0,4)+'<i></i><button data-act="method">Method &amp; sources '+icon('info',14)+'</button></footer></div>'
}
function loading(problem=''){
 return header()+'<section class="wait"><img src="krill.svg" alt="" width="90" height="90"><h2>'+(problem?'Couldn’t open the archive':'Finding shared spellings')+'</h2><span id="status" role="status">'+safe(problem)+'</span>'+(problem?'<button data-act="refresh" class="refresh">Try again</button>':'<progress></progress>')+'</section>'
}
