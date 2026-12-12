import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

function visit({hash='#room',linked=false,chatEnabled=true,storage=new Map()}={}) {
  const events={};
  const elements=Object.fromEntries(['welcome','link-help','open-chat'].map(id=>[id,{
    addEventListener(type,callback){this[type]=callback;}
  }]));
  const dialog=elements.welcome;
  dialog.open=false;
  dialog.showModal=()=>{dialog.open=true;};
  const onClose=()=>{dialog.open=false;dialog.closed();};
  dialog.close=onClose;
  dialog.addEventListener=(type,callback)=>{if(type==='close')dialog.closed=callback;};
  vm.runInNewContext(readFileSync(new URL('../public/welcome.js',import.meta.url),'utf8'),{
    location:{hash},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    document:{getElementById:id=>elements[id],addEventListener:(type,cb)=>{events[type]=cb;}},
    AbortSignal,fetch:async()=>({ok:true,json:async()=>({linked:true})})
  });
  events['web-ready']({detail:{linked,chatEnabled}});
  return {dialog,help:elements['link-help'],events,open:elements['open-chat']};
}
test('unlinked visitors can dismiss onboarding, return later and pair in another tab',async()=>{
  const storage=new Map();
  const first=visit({storage});
  assert.ok(first.dialog.open);
  first.dialog.close();
  const next=visit({storage});
  assert.equal(next.dialog.open,false);
  next.help.click();assert.ok(next.dialog.open);
  next.open.click();assert.equal(next.dialog.open,false);
  await next.events.visibilitychange();assert.ok(next.help.hidden);
  next.events['recap-linked']({detail:{linked:false}});
  assert.equal(next.help.hidden,false);assert.equal(next.dialog.open,false);
});
test('welcome does not interrupt private links, linked visitors or rooms without Chat',()=>{
  for(const options of [{hash:'#pair='+'A'.repeat(32)},{linked:true},{chatEnabled:false}]){
    const v=visit(options);
    assert.equal(v.dialog.open,false);
    if (!options.hash) assert.ok(v.help.hidden);
  }
});
