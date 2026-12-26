'use strict';
const assert=require('node:assert/strict');
const {branchInfo,answerOptions,recordedCuts,rankedCuts,recordedPairs,targetLabel}=require('./ui/parent.js');
const hit={mode:'Endless #1',slot:5,word:'tonos',answer:'Toro',points:85,status:'accepted'};
const records=[hit,hit,{...hit,answer:'Toho',slot:6},{...hit,answer:'Wrong',slot:4,points:100},
 {...hit,status:'direct',slot:3},{...hit,status:'no echo',slot:7}];
assert.deepEqual(recordedCuts(records),[{word:'tonos',hits:2}]);
assert.equal(targetLabel('Maraná'),'marana');
assert.equal(targetLabel('Name 123'),'');
assert.equal(targetLabel('two words'),'');
assert.equal(recordedPairs(new Set(['toho']),records).length,1);
const root={word:'tonos',hits:[{a:'Toro',p:85,tie:1,d:1},{a:'toto',p:60,tie:1,d:1},{a:'Toto',p:85,tie:1,d:1},{a:'Tono',p:85,tie:2,d:1}]};
const edge={fits:true,word:'toro',distance:1};
assert.equal(branchInfo(edge,root,records).kind,'verified');
assert.equal(branchInfo({...edge,word:'toto'},root,records).q,2);
assert.equal(branchInfo({...edge,word:'tono'},root,records).kind,'spelling');
assert.equal(branchInfo({...edge,word:'other',fits:false},root,records).kind,'outside');
const d={words:{tonos:root},deepCuts:[{word:'abcde',hits:1,days:1,answers:['toro']},{word:'tonos',hits:3,days:2},{word:'testa',hits:3,days:3}]};
assert.deepEqual(rankedCuts(d).map(x=>x.word),['testa','tonos','abcde']);
assert.equal(answerOptions(d,records).find(x=>x.word==='toro').source,'Recorded');
for(const file of process.argv.slice(2)){
 const d=JSON.parse(require('fs').readFileSync(file)),best=rankedCuts(d);
 assert(best.length>0);
 assert.equal(new Set(best.map(x=>x.word)).size,best.length);
 for(const [word,r] of Object.entries(d.words)){
  const hits=r.hits.flatMap((h,i)=>h?.p===85&&h.d>0&&h.tie===1?[i]:[]);
  const item=d.deepCuts.find(x=>x.word===word);
  assert.equal(item.hits,hits.length);
  assert.equal(item.days,new Set(hits.map(i=>d.q[i].day)).size);
  assert(item.answers.every(x=>/^[a-z]{1,12}$/.test(x)));
 }
}
console.log('Parent evidence, exact 85s, ties, days and replay checks passed.');
