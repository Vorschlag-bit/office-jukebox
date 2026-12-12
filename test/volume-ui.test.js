import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

function fixture(){
  const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
  const html=read('queue.html');
  assert.match(html, /id="shared-volume"[^>]*>/);
  assert.doesNotMatch(html,/id="shared-volume"[^>]* hidden/);
  assert.ok(html.indexOf('/volume.js')<html.indexOf('/requests.js') && html.indexOf('/requests.js')<html.indexOf('/queue.js'));
  const nodes=new Map(), commands=[];
  let listener;
  const document={
    getElementById(id){
      assert.ok(html.includes('id="'+id+'"'));
      if(!nodes.has(id))nodes.set(id,{style:{setProperty(){}}});
      return nodes.get(id);
    },
    addEventListener(name,handler){assert.equal(name,'jukebox-volume');listener=handler;}
  };
  const context={document};
  vm.runInNewContext(read('volume.js'),context);
  context.mountSharedVolume(async data=>{commands.push({...data});return {text:'OK'};},async()=>{});
  const el=name=>document.getElementById('shared-volume-'+name);
  const report=detail=>listener({detail});
  const draft=value=>{el('level').value=value;el('level').oninput({target:el('level')});};
  return {el,report,draft,commands};
}
test('volume stays visible through disabled sharing, a disconnect and missing TV readings',async()=>{
  const {el,report,commands}=fixture();
  for(const status of [false,null]){
    report(status);
    for(const name of ['level','apply','up','down','query'])assert.equal(el(name).disabled,true);
    assert.ok(el('status').textContent);
  }
  report({level:null,waiting:false});
  assert.equal(el('level').disabled,true);
  assert.equal(el('query').disabled,false);
  await el('query').onclick();
  assert.deepEqual(commands,[{step:0}]);
});
test('volume buttons respect bounds, stale drafts, single-flight writes and confirmation',async()=>{
  const {el,report,draft,commands}=fixture();
  const receive=(level,waiting=false)=>report({level,waiting,requested:null});
  receive(0);
  assert.ok(el('down').disabled);
  const pending=el('up').onclick();
  await el('up').onclick();
  await pending;
  assert.deepEqual(commands,[{step:5}]);
  receive(100);
  assert.ok(el('up').disabled);
  await el('down').onclick();
  receive(95,true);
  assert.ok(el('level').disabled);
  receive(95);
  draft('40');
  receive(90);
  assert.equal(el('level').value,90);
  assert.ok(el('apply').disabled);
  draft('30');
  assert.equal(el('apply').disabled,false);
  el('form').onsubmit({preventDefault(){}});
  assert.deepEqual(commands,[{step:5},{step:-5},{level:30,expectedLevel:90}]);
});
