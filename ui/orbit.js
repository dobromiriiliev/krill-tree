'use strict';
const view3={yaw:-.47,pitch:.38,spin:false};
function orbitMarkup(focus,tree=false){
 return '<div class="orbitbox"><canvas id="orbital" data-focus="'+focus+'" data-tree="'+Number(tree)+'" tabindex="0" aria-label="'+(tree?'One word linked to seven prompts':'K-means members and centroids in three dimensions')+'. Drag or use arrow keys to rotate. Select a point or use the adjacent controls."></canvas><div class="orbittools"><button id="reset" title="Reset camera">Reset</button><button id="spin">'+(view3.spin?'Pause':'Rotate')+'</button></div></div>';
}
function startOrbit(){
 const canvas=$('#orbital');if(!canvas)return;
 const tree=!!+canvas.dataset.tree,ctx=canvas.getContext('2d');
 const palette=chartInk.groups;
 const model=state.model,focus=+canvas.dataset.focus;
 const center=tree?0:state.group;
 let points=[],scale=1;
 if(tree){
  const row=state.d.words[state.pick];
  points.push({v:[0,.23,0],color:chartInk.ink,label:row.word.toUpperCase(),major:true,root:true});
  for(let k=0;k<7;k++){
   const index=7*state.day+k,h=row.hits[index],a=Math.PI*2*k/7;
   points.push({v:[.93*Math.cos(a),deep(h)?.55:h?-.1:-.62,.93*Math.sin(a)],i:index,group:0,
    color:deep(h)?palette[0]:h?palette[2]:chartInk.miss,label:'Q'+(k+1),tip:(h?h.a:'Miss')+' · '+state.d.q[index].text});
  }
 }else{
  scale=1/Math.max(.00001,...model.items.map(a=>Math.hypot(...a.xy)));
  model.groups.forEach((g,j)=>points.push({v:g.xy.map(n=>n*scale),major:true,i:j,group:j,color:palette[j],label:String(j+1),tip:'Group '+(j+1)}));
  model.items.forEach((a,i)=>points.push({v:a.xy.map(n=>n*scale),i,group:a.group,color:palette[a.group],label:a.name,tip:a.name,selected:i===focus}));
 }
 let W,H,drag,nearest=null,projected=[],clock=0,frameId=0,visible=true;
 const play=$('#spin');
 function spin(on){view3.spin=on;play.textContent=on?'Pause':'Rotate';request()}
 function drawScene(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const ratio=Math.min(devicePixelRatio||1,2);
  if(w!==W||h!==H){W=w;H=h;canvas.width=W*ratio;canvas.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)}
  ctx.clearRect(0,0,W,H);
  const y=view3.yaw,p=view3.pitch,c=Math.cos(y),s=Math.sin(y),C=Math.cos(p),S=Math.sin(p);
  const unit=Math.min((W-70)*.48,(H-46)*(tree?.44:.49));
  function project([a,b,d]){
   const x=c*a+s*d,z=c*d-s*a,depth=z*C+b*S,k=4.6/(4.6-depth);
   return {x:W/2+unit*x*k,y:H*.52-unit*(b*C-z*S)*k,z:depth,k};
  }
  function line(a,b,color,width=1){
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function ring(t,r,color,w){
   ctx.beginPath();ctx.arc(t.x,t.y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
  }
  function text(label,x,y,color,size=12){
   ctx.font='600 '+size+'px -apple-system, sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y)
  }
  if(!tree){
   const origins=[[1,0,0],[0,1,0],[0,0,1]];
   origins.forEach((axis,i)=>{
    let b=project(axis);ctx.setLineDash([3,5]);
    line(project(axis.map(a=>-a)),b,chartInk.axis);ctx.setLineDash([]);
    text('PC'+(i+1),b.x,b.y-12,chartInk.muted,10);
   })
  }
  projected=points.map(a=>({...project(a.v),a}));
  const centers=projected.filter(o=>o.a.major);
  for(const t of projected){
   const a=t.a;
   if(!a.major&&(tree||a.group===center))line(centers[a.group],t,a.color+(tree?'ac':'55'),tree?1.25:1);
  }
  projected.sort((a,b)=>Number(!!a.a.major)-Number(!!b.a.major)||a.z-b.z);
  for(const t of projected){
   const a=t.a,highlight=a===nearest||a.selected;
   const r=t.r=(a.major?11.3:tree?12:highlight?6.4:points.length>65?3.75:5.2)*t.k;
   const x=t.x,y=t.y,u=a.color;
   ctx.globalAlpha=tree||a.major||highlight||a.group===center?1:.76;
   ctx.fillStyle=u;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ring(t,r,'#ffffff',1.25);
   if(highlight)ring(t,r+2.5,u,1.2);
   if((a.major&&!tree)||(tree&&!a.root))text(a.label,x,y+.2,'#fff',tree?10:12);
  }
  ctx.globalAlpha=1;
  const taken=projected.filter(t=>t.a.major||tree).map(t=>({x:t.x,y:t.y,width:t.r*2}));
  const picked=projected.filter(t=>tree?t.a.root:t.a===nearest&&!t.a.major).sort((x,z)=>Number(z.a===nearest)-Number(x.a===nearest));
  for(const t of picked){
   const a=t.a,raw=a.label,label=raw.length>20?raw.slice(0,19)+'…':raw;
   ctx.font='600 12px -apple-system,sans-serif';
   const width=ctx.measureText(label).width+18;
   const x=Math.max(6+width/2,Math.min(W-6-width/2,t.x));
   let y=t.y-t.r-18;
   const ys=[y,t.y+t.r+18,y-25,t.y+t.r+44,y-51];
   y=ys.find(v=>v>12&&v<H-12&&!taken.some(z=>Math.abs(x-z.x)<(width+z.width)/2+4&&Math.abs(v-z.y)<26))??Math.max(14,Math.min(H-14,y));
   taken.push({x,y,width});t.tag={x,y,width};
   ctx.fillStyle='#fffffff5';ctx.beginPath();ctx.roundRect(x-width/2,y-12,width,24,7);ctx.fill();
   ctx.strokeStyle=chartInk.grid;ctx.lineWidth=1;ctx.stroke();text(label,x,y+.5,a.color,12)
  }
 }
 function hit(e){
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  return projected.slice().reverse().find(t=>Math.hypot(x-t.x,y-t.y)<Math.max(t.r+4,10)||(t.tag&&Math.abs(t.tag.x-x)<t.tag.width/2&&Math.abs(t.tag.y-y)<12))?.a;
 }
 function request(){if(!frameId&&visible&&canvas.isConnected)frameId=requestAnimationFrame(tick)}
 function tick(ms){
  frameId=0;if(!canvas.isConnected||!visible)return;
  if(view3.spin&&!drag&&!nearest){
   if(ms-clock>=32){view3.yaw+=.00014*Math.min(55,ms-clock);clock=ms;drawScene()}
   request()
  }else drawScene();
 }
 function rotate(y,p){spin(false);view3.yaw+=y;view3.pitch=Math.max(-1.2,Math.min(1.2,view3.pitch+p));drawScene()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:false}};
 canvas.onpointermove=e=>{
  if(drag){
   let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(drag.moved||Math.abs(dx)+Math.abs(dy)>3){
    drag={x:e.clientX,y:e.clientY,moved:true};nearest=null;rotate(.009*dx,.008*dy)
   }
  }else{
   nearest=hit(e);if(tree&&nearest?.tip){$('#number').textContent=nearest.label;$('#prompt').textContent=nearest.tip}canvas.title=nearest?.major?nearest.tip||'':'Drag to rotate';canvas.style.cursor=nearest?'pointer':'grab';request()
  }
 };
 canvas.onpointerup=e=>{
  const a=hit(e),click=drag&&!drag.moved;drag=null;request();
  if(!click||!a||a.root)return;
  if(tree){state.view='rules';state.index=a.i}
  else{state.group=a.group;state.point=a.major?null:a.i}
  draw()
 };
 canvas.onpointerleave=()=>{nearest=null;request()};
 canvas.onpointercancel=()=>{drag=null;request()};
 canvas.onkeydown=e=>{
  const delta={ArrowRight:[.15,0],ArrowLeft:[-.15,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
  if(delta){rotate(...delta);e.preventDefault()}
 };
 play.onclick=()=>spin(!view3.spin);
 $('#reset').onclick=()=>{view3.yaw=-.47;view3.pitch=.38;drawScene()};
 const ro=new ResizeObserver(()=>{if(canvas.isConnected)drawScene();else ro.disconnect()});ro.observe(canvas);
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!canvas.isConnected)io.disconnect();else request()});io.observe(canvas);
 drawScene();request();
}
