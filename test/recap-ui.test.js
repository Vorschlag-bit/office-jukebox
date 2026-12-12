import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';

test('monthly view renders real template IDs, moves cards, expands ranks and ignores late responses',async()=>{
  const html=readFileSync(new URL('../public/queue.html',import.meta.url),'utf8');
  class Element {
    children=[]; dataset={};
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(){}
  }
  const elements=new Map([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const el=id=>elements.get(id);
  const requests=[];
  const events={};
  const environment={
    window:{addEventListener:(k,f)=>events[k]=f,scrollTo(){}},
    document:{createElement:()=>new Element(),getElementById:el,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f},
    location:{hash:'#recap'},Option:class {},AbortSignal,
    fetch:url=>new Promise(resolve=>requests.push(data=>resolve({ok:true,json:async()=>data})))
  };
  vm.runInNewContext(readFileSync(new URL('../public/recap.js',import.meta.url),'utf8'),environment);
  const report={months:['2026-12','2026-11'],month:'2026-12',total:11,people:[{name:'맑은 수달',count:11,rank:1}],mine:'맑은 수달',
    songs:Array.from({length:11},(_,i)=>({videoId:'test',title:'노래 '+i,rank:1,count:1}))};
  requests.shift()(report); await setImmediate();
  assert.equal(el('report').hidden,false);assert.equal(el('songs').children.length,10);
  el('more-songs').onclick();assert.equal(el('songs').children.length,11);
  el('next').onclick();assert.equal(el('total').textContent,'노래 0');
  el('next').onclick();assert.equal(el('total').textContent,'맑은 수달');
  events['web-ready']();assert.equal(el('pair').hidden,false);
  el('month').value='2026-11';el('month').onchange();
  el('month').value='2026-12';el('month').onchange();
  requests.pop()({...report,linked:true}); await setImmediate();
  requests.pop()({...report,total:0});await setImmediate();
  assert.equal(el('total').textContent,'11번 재생');assert.equal(el('pair').hidden,true);
});
