const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const records=vm.runInNewContext(fs.readFileSync(__dirname+'/ui/ledger.js','utf8')+';ledger');
const witness=new vm.Script(fs.readFileSync(__dirname+'/Witness.js','utf8'));
const context=vm.createContext({document:{body:{}},location:{origin:'https://krillion.io',pathname:'/'}});
function read(text){
 context.document.body.innerText=text;
 return witness.runInContext(context)
}
const home='THE DAILY DIVE\n▼ BEGIN DESCENT ▼\nDIVE #162\nARCHIVE';
for(const row of records){
 assert.match(row.day,/^\d{4}-\d{2}-\d{2}$/);
 assert(row.question && row.word);
 assert(!row.at && !row.proof && !row.receipt);
 assert(['accepted','no echo','check spelling'].includes(row.status));
 read(home);
 const question='PROMPT '+row.slot+' OF 7\n'+row.question+'\n▼ rarer answers sink deeper ▼\n';
 const pair=question+'“'+row.word+'” → corrects to“'+row.answer+'”\nsubmit again to confirm · or edit';
 if(row.points){
   assert.equal(read(pair),null);
   assert.equal(read('“different answer”\n+85 PTS'),null);
   assert.equal(read(pair),null);
   const scored='“'+row.answer+'”\n+'+row.points+' PTS · sink';
   let r=read(scored);assert.equal(r.word,row.word);assert.equal(r.points,row.points);assert.equal(r.answer,row.answer);
   assert.equal(read(scored),null);
 }else assert.equal(read(question+row.status),null);
}
for(const [run,total] of [[0,380],[1,330],[2,385]]){
 const hits=records.filter(r=>r.run===run&&r.points);
 assert.equal(hits.length,7);assert.equal(hits.reduce((s,r)=>s+r.points,0),total)
}
console.log('Verified historical records, rejection cases, duplicate handling and three final scores.');
