const assert=require('node:assert/strict');
const {wordChoices,filterChoices}=require('./ui/words.js');
const {words}=require('./ui/trials.js');
const d={profiles:[['marandas','01111010000000'],['other','11000000000001'],['tonos','10000000000000']],
 rank:['marandas'],combo:[{word:'backup'}],five:['tonos'],longer:[],
 words:{backup:{deep:2,days:1},custom:{deep:1,days:1}}};
for(const word of words)d.words[word]={deep:1,days:1};
const list=wordChoices(d,words,'custom');
assert.equal(list.length,new Set(list.map(r=>r.word)).size);
assert.deepEqual(list[0],{word:'marandas',hits:5,days:1});
assert.deepEqual(list[1],{word:'other',hits:3,days:2});
assert.equal(filterChoices(list,' ','daily',words).length,7);
assert.equal(filterChoices(list,' TOnoS ', 'all', words)[0].word,'tonos');
assert.deepEqual(filterChoices(list,'','long',words),[list[0]]);
assert.deepEqual(filterChoices(list,'xx','five',words),[]);
assert.equal(filterChoices(list,'other','five',words)[0].days,2);
assert.equal(list.filter(r=>r.word==='custom').length,1);
for(const file of process.argv.slice(2)){
 const report=JSON.parse(require('fs').readFileSync(file));
 const choices=wordChoices(report,words,report.rank[0]);
 assert.equal(choices[0].hits,report.words[report.rank[0]].deep);
 assert.equal(new Set(choices.map(r=>r.word)).size,choices.length);
 for(const [word,mask] of report.profiles){
  const row=choices.find(r=>r.word===word);
  assert.equal(row.hits,[...mask].filter(x=>x==='1').length);
  assert.equal(row.days,mask.match(/.{7}/g).filter(d=>d.includes('1')).length);
 }
}
console.log('Word list coverage, filters, search and deduplication passed.');
