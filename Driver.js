// Evaluated only in the top frame, in WebKit's isolated client world.
if(location.origin!=='https://krillion.io'||location.pathname!=='/'||location.search||!document.body)return null;
const shown=x=>x.getClientRects().length && getComputedStyle(x).visibility!=='hidden' && !x.disabled;
const buttons=[...document.querySelectorAll('button')].filter(shown);
function only(list){return list.length===1?list[0]:null}
const button=label=>only(buttons.filter(x=>x.innerText.trim()===label));
const input=only([...document.querySelectorAll('input[aria-label="Your answer"]')].filter(shown));
const controls={begin:button('▼ BEGIN DESCENT ▼'),submit:button('DIVE'),descend:button('DESCEND ▼'),
 mute:only(buttons.filter(x=>x.ariaLabel==='turn sound off'))};
const o=Trials.snapshot(document.body.innerText);
if(checkOnly)return {number:o.home,ready:!!controls.begin};
Object.assign(o,{field:!!input,value:input?.value,begin:!!controls.begin,submit:!!controls.submit,
 descend:!!controls.descend,sound:!!controls.mute});
const action=Trials.advance(run,o,Date.now());
if(action==='fill'){
 const text=run.pending.word;
 if(!Trials.words.includes(text))throw Error('Invalid candidate');
 input.focus();
 Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,text);
 input.dispatchEvent(new Event('input',{bubbles:true}));
}else if(action)controls[action].click();
return run;
