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
  const report={months:['2026-12','2026-11'],month:'2026-12',total:11,people:['맑은 수달','고요한 달빛','신나는 토끼','명랑한 판다','다정한 고래'].map((name,i)=>({name,count:i?2:3,rank:i?2:1})),mine:'맑은 수달',
    songs:Array.from({length:11},(_,i)=>({videoId:'test',title:'노래 '+i,rank:1,count:1}))};
  requests.shift()(report); await setImmediate();
  assert.equal(el('report').hidden,false);assert.equal(el('songs').children.length,10);
  const cast=kind=>el(kind).children.slice(0,5).map(row=>row.children[1].children[0].title);
  const december=cast('people');
  assert.deepEqual(new Set(december),new Set(['우사기','치이카와','하치와레','쿠리만쥬','시사']));
  const photos=el('people').children.map(row=>row.children[1].children[0].src);
  assert.equal(new Set(photos).size,5);
  for(const src of photos) {
    assert.match(src,/-wallpaper\.jpg$/);
    assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length>0);
  }
  const album=el('songs').children[0].children[1];
  assert.equal(album.src,'https://i.ytimg.com/vi/test/default.jpg');
  assert.equal(album.referrerPolicy,'no-referrer');
  assert.equal(album.loading,'lazy');
  el('more-songs').onclick();assert.equal(el('songs').children.length,11);
  assert.equal(el('star-art').src,'/chiikawa-car.png');
  el('next').onclick();assert.equal(el('total').textContent,'노래 0');
  assert.equal(el('total').title,'노래 0');
  assert.equal(el('star-art').src,'/usagi-car.png');
  el('next').onclick();assert.equal(el('total').textContent,'맑은 수달');
  assert.equal(el('star-art').src,'/hachiware-car.png');
  el('next').onclick();assert.equal(el('star-art').src,'/chiikawa-car.png');
  events['web-ready']();assert.equal(el('pair').hidden,false);
  el('month').value='2026-11';el('month').onchange();
  el('month').value='2026-12';el('month').onchange();
  requests.pop()({...report,linked:true}); await setImmediate();
  requests.pop()({...report,total:0});await setImmediate();
  assert.equal(el('total').textContent,'11번 재생');assert.equal(el('pair').hidden,true);
  el('month').value='2026-11';el('month').onchange();
  requests.shift()({...report,month:'2026-11'});await setImmediate();
  assert.ok(cast('people').every((name,j)=>name!==december[j]));
  el('month').value='2026-12';el('month').onchange();
  requests.shift()(report);await setImmediate();
  assert.deepEqual(cast('people'),december);
});

test('opening a private link strips the fragment before requests and requires a deliberate click',()=>{
  const token='A'.repeat(32);
  const location={hash:'#pair='+token,pathname:'/queue'};
  const nodes=new Map(), events=[], paths=[];
  const get=id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id);};
  const context={
    location,setTimeout(){},history:{replaceState(_,__,url){assert.equal(url,'/queue#recap');location.hash='#recap';}},
    window:{addEventListener(){},scrollTo(){}},
    document:{getElementById:get,querySelectorAll:()=>[],addEventListener(){},dispatchEvent:e=>events.push(e)},
    CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},
    AbortSignal,fetch:path=>{paths.push([path,location.hash]);return new Promise(()=>{});}
  };
  vm.runInNewContext(readFileSync(new URL('../public/recap.js',import.meta.url),'utf8'),context);
  assert.deepEqual(paths,[['/api/public/recap','#recap']]);assert.equal(events.length,0);
  get('accept-link').onclick();
  assert.equal(events[0].detail,token);
  get('decline-link').onclick();get('accept-link').onclick();
  assert.equal(events[1].detail,'');
});
