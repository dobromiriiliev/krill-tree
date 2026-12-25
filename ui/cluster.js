// Numeric routines are local and independent of the renderer.
// Deterministic k-means++ initialization, multiple runs of Lloyd's algorithm.
'use strict';
const dist2=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return s};
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
const mean=xs=>{let m=Array(xs[0].length).fill(0);for(let x of xs)for(let i=0;i<m.length;i++)m[i]+=x[i]/xs.length;return m};
function kmeans(xs,k){
 if(!xs.length)return null;
 k=Math.min(Math.max(1,k),new Set(xs.map(x=>x.join(','))).size);
 let seed=781139,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let best=null;
 for(let trial=0;trial<10;trial++){
  const c=[xs[Math.floor(xs.length*rand())]];
  let mins=xs.map(()=>Infinity);
  while(c.length<k){
   mins=mins.map((d,i)=>Math.min(d,dist2(c.at(-1),xs[i])));
   let cut=rand()*mins.reduce((a,b)=>a+b,0);
   let next=mins.findIndex(v=>(cut-=v)<0);
   c.push(xs[next<0?mins.indexOf(Math.max(...mins)):next]);
  }
  let labels=xs.map(()=>-1),iter=0;
  for(;iter<100;iter++){
   let change=false;
   let parts=c.map(()=>[]);
   for(let i=0;i<xs.length;i++){
    let nearest=0,score=Infinity;
    for(let j=0;j<k;j++){
     const d=dist2(xs[i],c[j]);
     if(d<score){score=d;nearest=j}
    }
    if(labels[i]!==nearest)change=true;
    labels[i]=nearest;parts[nearest].push(i);
   }
   if(!change)break;
   for(let j=0;j<k;j++){
    if(!parts[j].length){
     let far=-1,ix=-1;
     for(let i=0;i<xs.length;i++){
      if(parts[labels[i]].length<2)continue;
      let v=dist2(xs[i],c[labels[i]]);
      if(v>far){far=v;ix=i}
     }
     parts[labels[ix]]=parts[labels[ix]].filter(i=>i!==ix);
     parts[j]=[ix];labels[ix]=j;
    }
   }
   for(let j=0;j<k;j++)c[j]=mean(parts[j].map(i=>xs[i]));
  }
  let loss=xs.reduce((total,x,i)=>total+dist2(x,c[labels[i]]),0);
  if(!best||loss<best.loss-1e-10)best={c,labels,loss,iter};
 }
 // Order groups by size, with a stable tie breaker for consistent colors.
 const groups=best.c.map((center,j)=>{
  let members=best.labels.map((v,i)=>v===j?i:-1).filter(i=>i>=0);
  members.sort((a,b)=>dist2(xs[a],center)-dist2(xs[b],center));
  return {center,members,closest:members[0]}
 }).sort((a,b)=>b.members.length-a.members.length||a.closest-b.closest);
 const labels=xs.map(()=>0);
 groups.forEach((g,j)=>g.members.forEach(i=>labels[i]=j));
 return {groups,labels,loss:best.loss,iterations:best.iter};
}
// Power iteration on the centered data matrix. Remove the first direction
// before finding the second. PCA is for display only.
function project(xs,dimensions=2){
 const m=mean(xs),z=xs.map(x=>x.map((n,i)=>n-m[i]));
 const axes=[],total=z.reduce((s,x)=>s+dot(x,x),0);
 let explained=0;
 for(let j=0;j<dimensions;j++){
  let v=m.map((_,i)=>Math.sin((i+1)*(j+1)*1.6327));
  for(let step=0;step<90;step++){
   let u=m.map(()=>0);
   for(const x of z){
    let d=dot(x,v);for(let i=0;i<u.length;i++)u[i]+=x[i]*d;
   }
   for(const axis of axes){
    let d=dot(axis,u);for(let i=0;i<u.length;i++)u[i]-=d*axis[i];
   }
   let norm=Math.sqrt(dot(u,u));
   if(norm<1e-10){v=m.map(()=>0);break}
   let next=u.map(n=>n/norm);
   if(dist2(next,v)<1e-14){v=next;break}
   v=next;
  }
  axes.push(v);explained+=z.reduce((s,x)=>s+dot(x,v)**2,0);
 }
 return {variance:total?Math.round(100*explained/total):0,xy:x=>axes.map(a=>dot(a,x)-dot(a,m))};
}
function clusterInput(d,r,type){
 if(type==='parents'){
  let profiles=new Map(d.profiles);
  for(let w of ['bonos','ronos','sonos','james',r.word]){
   profiles.set(w,d.words[w].hits.map(h=>deep(h)?'1':'0').join(''));
  }
  return Array.from(profiles,([name,mask])=>({name,x:[...mask].map(Number),q:[],size:[...mask].filter(x=>x==='1').length}));
 }
 // Each normalized spelling contributes one point even when it repeats.
 let leaves=new Map(),vocabulary=new Set();
 r.hits.forEach((h,i)=>{
  if(!deep(h))return;
  if(!leaves.has(h.stem)){
   const grams={},p='^'+h.stem+'$';
   for(let j=0;j<p.length-1;j++){
    const g=p.slice(j,j+2);vocabulary.add(g);grams[g]=(grams[g]||0)+1;
   }
   leaves.set(h.stem,{name:h.a,stem:h.stem,q:[],grams});
  }
  leaves.get(h.stem).q.push(i);
 });
 return Array.from(leaves.values(),a=>{
  let row=Array.from(vocabulary,g=>a.grams[g]||0),size=Math.sqrt(dot(row,row));
  return {...a,x:row.map(x=>x/size),size:a.q.length};
 });
}
function clusterModel(d,r,type,k,dimensions=2){
 let items=clusterInput(d,r,type);
 if(items.length<2)return null;
 let xs=items.map(a=>a.x),model=kmeans(xs,k),pca=project(xs,dimensions);
 if(model.groups.length<2)return null;
 items.forEach((a,i)=>{a.xy=pca.xy(a.x);a.group=model.labels[i]});
 for(let g of model.groups)g.xy=pca.xy(g.center);
 return {...model,items,variance:pca.variance};
}
if(typeof module!=='undefined')module.exports={clusterModel,project,kmeans,mean,dist2};
