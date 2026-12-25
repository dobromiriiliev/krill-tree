// One source pixel per character. The text beside each icon is its label.
const pixelInk={n:'#003366',w:'#fff',c:'#ffffcc',l:'#badcf4',b:'#6699cc',o:'#ff9900',y:'#ffcc66',d:'#995500',r:'#c63019',p:'#ff7854',s:'#ffad85',g:'#008040',m:'#66dd99',a:'#184977',k:'#071e35'};
const drawings={
 krill:[
  '..wwww..........',
  '......ww........',
  '.www....w.......',
  '....ww..wwwww...',
  '.....wwwsspppw..',
  '..wwwwsspprspprw',
  '.wssskppspyprsppw',
  'wpppskpsspypprsww',
  '.wrpppsspyrpssrw',
  '..wrrppwyrpprpsw',
  '....wwwwrrrppsww',
  '....w.w.wwrrprw.',
  '........owrppw..',
  '.......wppyrw...',
  '.......wrrpw....',
  '........www.....'
 ],
 bars:['................','...........nnnn.','...........nyon.','......nnnn.nyon.','......nwwn.nyon.','......nlbn.nyon.','.nnnn.nlbn.nyon.','.nwwn.nlbn.nyon.','.nmmn.nlbn.nyon.','.nmgn.nlbn.nyon.','.nmgn.nlbn.nyon.','.nmgn.nlbn.nyon.','.nnnn.nnnn.nnnn.','................','.nnnnnnnnnnnnnn.','................'],
 book:['...nnnnnnnnnn...','..nooooooooyn...','.nyyyyyyyyyynn..','.ndwwwwwwwwwnn..','.ndwwwwwwwwwnn..','.ndwbbbbbbbwnn..','.ndwwwwwwwwwnn..','.ndwbbbbbwwwnn..','.ndwwwwwwwgwnn..','.ndwwwwwwggwnn..','.ndwwwgwggwwnn..','.ndwwwgggwwwnn..','.ndwwwwgwwwwnn..','.nnnnnnnnnnnnn..','..nnnnnnnnnnn...','................'],
 folder:['................','................','..ddddd.........','.dcccccd........','.dcyyyyddddddd..','.dcyyyyyyyyyyyd.','.dccccccccccccd.','.dcyyyyyyyyyyyd.','.dcyyyyyyyyyyyd.','.dcyyyyyyyyyyyd.','.dcyyyyyyyyyyyd.','.dcyyyyyyyyyyyd.','.dcoooooooooood.','.dddddddddddddd.','................','................'],
 chart:['.nnnnnnnnnnnnnn.','.nwwwwwwwwwwwwn.','.nwbbbwbbbwbbwn.','.nwwwwwwwwwwwwn.','.nwbbbwbbbwbbwn.','.nwwwwwwwwwwwwn.','.nwwwwwwwwwgwwn.','.nwwwwgwwwgggwn.','.nwwwgggwggwggn.','.nwwggwgggwwwwn.','.nwggwwwgwwwwwn.','.nwwwwwwwwwwwwn.','.nnnnnnnnnnnnnn.','......nbbn......','....nnnnnnnn....','................'],
 point:['................','.....nnnnnn.....','...nnmmmmmmnn...','..nmmwwmmmmggn..','..nmwwwmmmgggn..','.nmmwwmmmmggggn.','.nmmmmmmmgggggn.','.nmmmmmmggggggn.','.nmmmmmgggggggn.','.nmmmmggggggggn.','.nmmmgggggggggn.','..nggggggggggn..','..nggggggggggn..','...nnggggggnn...','.....nnnnnn.....','................']
};
const sprites=new Map();
function pixel(name,size=16){
 const key=name+size;
 if(sprites.has(key))return sprites.get(key);
 const lines=drawings[name],paths={};
 lines.forEach((line,y)=>[...line].forEach((color,x)=>{
   if(color!=='.')paths[color]=(paths[color]||'')+'M'+x+' '+y+'h1v1h-1z';
 }));
 const width=Math.max(...lines.map(row=>row.length));
 const svg='<svg aria-hidden="true" class="pixels" width="'+Math.round(size*width/16)+'" height="'+size+'" viewBox="0 0 '+width+' 16">'+Object.entries(paths).map(([k,d])=>'<path fill="'+pixelInk[k]+'" d="'+d+'"/>').join('')+'</svg>';
 sprites.set(key,svg);return svg;
}
