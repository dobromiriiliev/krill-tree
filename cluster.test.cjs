const assert=require('node:assert/strict');
const {kmeans,project,mean,dist2,clusterModel}=require('./ui/cluster.js');
global.deep=h=>h&&h.p>=85&&!h.split;
const pairs=[[0,0],[0,1],[6,7],[7,7]];
let result=kmeans(pairs,2);
assert.equal(result.labels[0],result.labels[1]);
assert.notEqual(result.labels[0],result.labels[3]);
assert.equal(result.loss,1);
assert.equal(kmeans([[0],[0],[0]],5).groups.length,1);
assert.equal(project([[1,1],[2,2],[3,3]]).variance,100);
for (const file of process.argv.slice(2)){
 const d=JSON.parse(require('fs').readFileSync(file)),r=d.words[d.rank[0]];
 for(const type of ['parents','leaves']){
  for(const dim of [2,3])for(let k=2;k<=6;k++){
   let m=clusterModel(d,r,type,k,dim);
   assert(m);assert.equal(m.groups.length,Math.min(k,new Set(m.items.map(a=>a.x.join(','))).size));
   let seen=new Set;
   for(let g of m.groups){
    assert(g.members.length>0);assert(g.members.includes(g.closest));
    assert(dist2(mean(g.members.map(i=>m.items[i].x)),g.center)<1e-16);
    for(let i of g.members){
     const x=m.items[i].x;
     assert(!seen.has(i));seen.add(i);
     assert.equal(m.items[i].xy.length,dim);assert(m.items[i].xy.every(Number.isFinite));
     assert(dist2(m.items[g.closest].x,g.center)<=dist2(x,g.center)+1e-10);
     for(let other of m.groups)assert(dist2(x,other.center)>=dist2(x,g.center)-1e-10);
    }
   }
   assert.equal(m.items.length,seen.size);
   if(k===3)console.log(file,dim,type,m.items.length,m.variance,m.groups.map(g=>[m.items[g.closest].name,g.members.length]));
  }
 }
}
console.log("K-means and PCA checks passed");
