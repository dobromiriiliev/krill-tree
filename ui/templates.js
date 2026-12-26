function dashboard({d,m,pick,day,filter,more,view,index,draft}){
 const r=d?.words[pick],limit=r?budget(d,r):0;
 const solo=r?.hits.filter(h=>h?.d>0&&h.tie===1&&h.p===85).length;
 let alert=m?.warning||m?.lag?'<div class="warn">'+safe(m.warning||'')+' Latest saved dive is '+date(d.q[0].date)+'.</div>':'';
 const observedView=view==='rates'||view==='verified';
 const context=observedView?'Recorded game results':'Local estimates · '+limit+' edit'+(limit===1?'':'s')+' allowed';
 const frame=header(view,context)+'<div class="wrap content">';
 if(view==='rates')return frame+ratesPage()+'</div>';
 if(view==='verified')return frame+checkedOverview()+'</div>';
 const chooser='<section class="card wordbox"><div class="entry"><label for="typed">Test a word</label><div><input type="text" id="typed" value="'+safe(draft??pick)+'" placeholder="Enter a word" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="10" aria-describedby="hint">'+ib('copy','copy','Copy '+pick)+'</div><div id="hint">'+(pick===d.rank[0]?'Top estimate for 85+ hits':'<button data-act="pick" data-word="'+d.rank[0]+'">Top 85+ word · '+d.rank[0]+'</button>')+'</div></div><div class="metrics"><div title="One nearest answer, worth 85 points and at least one edit away"><b>'+solo+'<small> / '+d.q.length+'</small></b><span>Predicted 85s</span></div><div title="Includes direct answers, safe ties and 100-point answers"><b>'+r.deep+'</b><span>All 85+ hits</span></div><div><b>'+r.days+'<small> / '+d.q.length/7+'</small></b><span>Dives reached</span></div></div><div class="handoff"><button data-act="play">'+icon('copy',16)+' Copy &amp; open Krillion '+icon('arrow',16)+'</button><span>Paste in the game to test.</span></div></section>';
 let body;
 if(view==='k')body=clusterPanel(d,r);
 else if(view==='rules')body=decision(d,r,index);
 else if(view==='rank')body='<div class="grid rankings"><div><div class="card">'+hero(d,r,day)+'</div>'+heatmap(d,r)+'</div>'+ranking(d,pick,filter,more)+'</div>'+backup(d);
 else if(state.parent&&state.parent.root.word===pick)body=parentTree(d,state.parent);
 else body='<div class="grid overview"><article class="card">'+graph(d,r,day)+'</article>'+heatmap(d,r)+'</div>'+backup(d);
 return frame+toolbar(d,m)+alert+chooser+exploreBar(draft??pick,view)+'<div class="emptyhelp">Type a word to see possible corrections, or <button data-act="pick" data-word="'+d.rank[0]+'">use '+d.rank[0]+'</button>.</div>'+verifiedNote(pick)+'<div id="results">'+body+'</div><footer>'+fmt(d.tested)+' candidate words · '+fmt(d.rows)+' answer entries · '+date(d.q.at(-1).date)+' – '+date(d.q[0].date)+', '+d.q[0].date.slice(0,4)+'<i></i><button data-act="method">Method &amp; sources '+icon('info',14)+'</button></footer></div>'
}
function loading(problem=''){
 return header(state.view)+'<section class="wait"><img src="krill.svg" alt="" width="90" height="90"><h2>'+(problem?'Couldn’t open the archive':'Finding shared spellings')+'</h2><span id="status" role="status">'+safe(problem)+'</span>'+(problem?'<button data-act="refresh" class="refresh">Try again</button>':'<progress></progress>')+'</section>'
}
