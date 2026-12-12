import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Engine } from '../src/engine.js';
import { MemoryStore } from '../src/store.js';
import { BrowserAdapter } from '../src/adapters.js';
import { monthOf, recordPlay, recap, registerCode, linkBrowser } from '../src/recap.js';
const at=Date.parse('2026-12-31T14:59:59Z');
const song=(requestedBy,videoId='dQw4w9WgXcQ')=>({requestedBy,videoId,title:'Song '+videoId});
const code='ABC123456789';
const issue=(state,now=at)=>registerCode(state,{user:'users/secret',at:now,linkDigest:createHash('sha256').update(code).digest('hex')},now);

test('one confirmed playback per request, no buffering, resume or replayed events',async()=>{
  const store=new MemoryStore();
  const e=new Engine({store,now:()=>at,adapter:new BrowserAdapter(),youtube:{resolve:async()=>song('ignored')}});
  await e.heartbeat('browser-1');
  await e.command({text:'추가 test',user:'users/secret'});
  assert.equal(store.state.recaps,undefined);
  const play=event=>e.playerEvent({clientId:'browser-1',sessionId:e.state.current.sessionId,event});
  for(const event of ['playing','playing','paused','playing','ended']) await play(event);
  assert.equal(recap(e.state,at,'2026-12').total,1);
  assert.doesNotMatch(JSON.stringify(e.snapshot()),/secret|recaps|identitySalt/);
});
test('KST rollover, repeat-safe linked identity, merge before link, separate public totals',()=>{
  const s={};
  for(const u of ['users/secret','web-test','web-test']) recordPlay(s,song(u),at);
  const webName=recap(s,at,'2026-12','web-test').mine;
  issue(s); linkBrowser(s,'web-test',code,at);
  assert.throws(()=>linkBrowser(s,'web-other',code,at),{code:'LINK_CODE'});
  issue(s); assert.throws(()=>linkBrowser(s,'web-other',code,at),{code:'LINK_CODE'});
  const old=recap(s,at,'2026-12','web-test');
  assert.equal(old.mine,webName);assert.equal(old.people.length,1);assert.equal(old.people[0].count,3);assert.equal(old.mine,old.people[0].name);
  const clone=JSON.parse(JSON.stringify(s));
  for(const u of ['users/secret','web-test']) recordPlay(clone,song(u),at+1000);
  const next=recap(clone,at+1000,'2027-01','web-test');
  assert.equal(next.people.length,1);assert.equal(next.total,2);assert.notEqual(next.mine,old.mine);
  assert.equal(recap(clone,at+1000,'2026-12','web-test').mine,null);
  assert.doesNotMatch(JSON.stringify(next),/users\/|web-test|secret|salt|linkDigest|account|requestedBy/);
  assert.doesNotMatch(JSON.stringify(clone.recaps),/users\/|web-test/);
});
test('stale code and invalid month rejected, 12 months retained across years',()=>{
  const s={};issue(s);assert.throws(()=>linkBrowser(s,'web-x',code,at+300000),{code:'LINK_CODE'});
  for(let i=0;i<=12;i++) recordPlay(s,song('users/a'),Date.UTC(2025,i,10));
  assert.equal(Object.keys(s.recaps).length,12);assert.equal(s.recaps['2025-01'],undefined);
  assert.equal(recap(s,at,'2026-13'),null);assert.equal(monthOf(at,1),'2027-01');
});
test('safe unique nicknames, tied ranks, no automatic or manual TV playback',()=>{
  const state={};
  for(let i=0;i<150;i++) recordPlay(state,song('users/'+i),at);
  for(const source of ['external_tv','background']) recordPlay(state,{...song('users/a'),source},at);
  for(const user of ['local','unknown',undefined]) recordPlay(state,song(user),at);
  recordPlay(state,song('local-admin'),at);
  const report=recap(state,at,'2026-12');
  assert.equal(report.total,150);assert.equal(report.songs.length,1);
  assert.equal(new Set(report.people.map(x=>x.name)).size,150);
  assert.ok(report.people.every(x=>x.rank===1 && /^[가-힣]+ [가-힣]+$/.test(x.name)));
});

test('Chat lookup returns the merged web rank without dispatch or disclosure',async()=>{
  const store=new MemoryStore(), e=new Engine({store,now:()=>at,adapter:new BrowserAdapter()});
  recordPlay(e.state,song('web-x'),at);
  issue(e.state);linkBrowser(e.state,'web-x',code,at);
  const name=recap(e.state,at,monthOf(at),'web-x').mine;
  const reply=await e.command({text:'내순위',user:'users/secret'});
  assert.ok(reply.includes(name));assert.match(reply,/1위 · 1회/);
  assert.doesNotMatch(reply,/secret|web-x|dQw4/);
  assert.match(await e.command({text:'내순위',user:'users/other'}),/아직/);
});

test('legacy administrator totals cannot appear in the new song chart',()=>{
  const state={};
  recordPlay(state,song('users/a'),at);
  const month=state.recaps['2026-12'];
  delete month.userOnly;
  month.songs['v:old']={videoId:'old',title:'admin song',count:3};
  const before=recap(state,at,'2026-12');
  assert.equal(before.total,1); assert.equal(before.incomplete,true);assert.deepEqual(before.songs,[]);
  recordPlay(state,song('web-b','s7gef3SXSbY'),at);
  const after=recap(state,at,'2026-12');
  assert.equal(after.total,2); assert.equal(after.songs.length,1);
  assert.equal(after.songs[0].videoId,'s7gef3SXSbY');
  assert.ok(month.legacySongs['v:old']);assert.doesNotMatch(JSON.stringify(after),/admin song/);
});

test('late pairing merges each retained month once using the web name, leaving other visitors alone',()=>{
  const state={}, names=[];
  for(const time of [at,at+1000]){
    for(const user of ['web-test','users/secret','web-other','users/secret']) recordPlay(state,song(user),time);
    names.push(recap(state,time,monthOf(time),'web-test').mine);
  }
  issue(state,at+1000);
  linkBrowser(state,'web-test',code,at+1000);
  for(const [i,month] of ['2026-12','2027-01'].entries()){
    const result=recap(state,at+1000,month);
    assert.equal(result.people.length,2);
    assert.equal(result.people[0].name,names[i]);
    assert.equal(result.people[0].count,3);
    assert.equal(result.songs[0].count,4);
  }
});
