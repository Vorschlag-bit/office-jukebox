import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { MemoryStore, Store } from '../src/store.js';
import { BrowserAdapter } from '../src/adapters.js';
import { AppError } from '../src/util.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = 'https://youtu.be/dQw4w9WgXcQ';
function setup(options = {}) {
  let at = 100000;
  const store = options.store || new MemoryStore();
  const engine = new Engine({ store, youtube: { resolve: async q => ({ videoId: 'dQw4w9WgXcQ', title: q }) }, adapter: new BrowserAdapter(), now: () => at, ...options });
  return { engine, store, tick: n => { at += n; } };
}
const add = (engine, extra = {}) => engine.command({ text: `추가 ${URL}`, ...extra });
test('offline browser preserves queue without claiming playback', async () => {
  const { engine } = setup(); await add(engine);
  assert.equal(engine.state.current, null); assert.equal(engine.state.queue.length, 1); assert.equal(engine.snapshot().player.online, false);
});
test('browser heartbeat dispatches; playing event is the only confirmation', async () => {
  const { engine } = setup(); await add(engine);
  await engine.heartbeat('client-1234'); assert.equal(engine.state.current.status, 'sent_unconfirmed');
  await engine.playerEvent({ clientId: 'client-1234', sessionId: engine.state.current.sessionId, event: 'playing' });
  assert.equal(engine.state.current.status, 'playing');
});
test('ended advances queue and stale ended event cannot skip new song', async () => {
  const { engine } = setup(); await engine.heartbeat('client-1234'); await add(engine); await add(engine);
  const sessionId = engine.state.current.sessionId;
  await engine.playerEvent({ clientId: 'client-1234', sessionId, event: 'playing' });
  await engine.playerEvent({ clientId: 'client-1234', sessionId, event: 'ended' });
  assert.notEqual(engine.state.current.sessionId, sessionId); assert.equal(engine.state.queue.length, 0);
  await assert.rejects(engine.playerEvent({ clientId: 'client-1234', sessionId, event: 'ended' }), { code: 'STALE' });
  assert.equal(engine.state.history.length, 1);
});
test('blocked autoplay is visible and never treated as success', async () => {
  const { engine } = setup(); await engine.heartbeat('client-1234'); await add(engine);
  await engine.playerEvent({ clientId: 'client-1234', sessionId: engine.state.current.sessionId, event: 'blocked' });
  assert.equal(engine.state.current.status, 'blocked');
});
test('unembeddable video error does not silently skip queued songs', async () => {
  const { engine } = setup(); await engine.heartbeat('client-1234'); await add(engine); await add(engine);
  await engine.playerEvent({ clientId: 'client-1234', sessionId: engine.state.current.sessionId, event: 'error' });
  assert.equal(engine.state.current.status, 'error'); assert.equal(engine.state.queue.length, 1);
});
test('concurrent duplicate Google messages enqueue exactly once and one reply', async () => {
  const { engine } = setup();
  await Promise.all(Array.from({ length: 20 }, () => add(engine, { eventId: 'spaces/a/messages/m', space: 'spaces/a' })));
  assert.equal(engine.state.queue.length, 1); assert.equal(engine.state.outbox.length, 1);
});
test('concurrent different requests preserve FIFO', async () => {
  const { engine } = setup(); await Promise.all(Array.from({ length: 15 }, (_, i) => engine.command({ text: `추가 song${i}` })));
  assert.deepEqual(engine.state.queue.map(x => x.title), Array.from({ length: 15 }, (_, i) => `song${i}`));
});
test('queue capacity protects search quota', async () => {
  const { engine } = setup({ maxQueue: 1 }); await add(engine);
  await assert.rejects(add(engine), { code: 'QUEUE_FULL' });
});
test('expired requests do not play on reconnect', async () => {
  const { engine, tick } = setup({ queueTtlMs: 1000 }); await add(engine); tick(1001); await engine.heartbeat('client-1234');
  assert.equal(engine.state.current, null); assert.equal(engine.state.history[0].status, 'expired');
});
test('second browser cannot steal active lease', async () => {
  const { engine } = setup(); await engine.heartbeat('client-1234');
  await assert.rejects(engine.heartbeat('client-5678'), { code: 'LEASE' });
});
test('replacement browser requires operator recovery instead of replay', async () => {
  const { engine, tick } = setup(); await engine.heartbeat('client-1234'); await add(engine); tick(15001); await engine.heartbeat('client-5678');
  assert.equal(engine.state.current.status, 'recovery_required');
  await assert.rejects(engine.playerEvent({ clientId: 'client-5678', sessionId: engine.state.current.sessionId, event: 'playing' }), { code: 'RECOVERY' });
});
test('same browser after long outage also requires recovery', async () => {
  const { engine, tick } = setup(); await engine.heartbeat('client-1234'); await add(engine); tick(15001); await engine.heartbeat('client-1234');
  assert.equal(engine.state.current.status, 'recovery_required');
});
test('native command acceptance does not claim playing or auto-advance', async () => {
  const adapter = { type: 'native', info: () => ({}), play: async () => ({ confirmed: false }), stop: async () => {} };
  const { engine, tick } = setup({ adapter }); await add(engine); await add(engine); tick(3600000);
  assert.equal(engine.state.current.status, 'sent_unconfirmed'); assert.equal(engine.state.queue.length, 1);
  await engine.command({ text: '확인', operator: true }); assert.equal(engine.state.current.confirmation, 'operator');
});
test('device timeout leaves uncertain current and preserves pending queue', async () => {
  const adapter = { type: 'native', info: () => ({}), play: async () => { throw new AppError('DEVICE_TIMEOUT', 'timeout', 504); }, stop: async () => {} };
  const { engine } = setup({ adapter }); await add(engine); await add(engine);
  assert.equal(engine.state.current.status, 'error'); assert.equal(engine.state.current.error, 'DEVICE_TIMEOUT'); assert.equal(engine.state.queue.length, 1);
});
for (const command of ['다음', '정지', '재시도', '확인']) test(`operator-only: ${command}`, async () => {
  const { engine } = setup(); await assert.rejects(engine.command({ text: command }), { code: 'FORBIDDEN' });
});
test('failed stop preserves current state and queue', async () => {
  const adapter = { type: 'native', info: () => ({}), play: async () => ({ confirmed: false }), stop: async () => { throw new AppError('DEVICE_TIMEOUT', 'timeout', 504); } };
  const { engine } = setup({ adapter }); await add(engine); await add(engine);
  await assert.rejects(engine.command({ text: '정지', operator: true }), { code: 'DEVICE_TIMEOUT' });
  assert.ok(engine.state.current); assert.equal(engine.state.queue.length, 1);
});
test('stop clears queue, retry issues a fresh session', async () => {
  const { engine } = setup(); await engine.heartbeat('client-1234'); await add(engine);
  const old = engine.state.current.sessionId; engine.state.current.status = 'error';
  await engine.command({ text: '재시도', operator: true }); assert.notEqual(engine.state.current.sessionId, old);
  await add(engine); await engine.command({ text: '정지', operator: true }); assert.equal(engine.state.current, null); assert.equal(engine.state.queue.length, 0);
});
test('restart restores queue and dedup but requires current recovery', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'jukebox-')); t.after(() => rmSync(dir, { recursive: true }));
  const { engine } = setup({ store: new Store(dir) }); await engine.heartbeat('client-1234'); await add(engine, { eventId: 'event-1' }); await add(engine);
  const restored = setup({ store: new Store(dir) }).engine;
  assert.equal(restored.state.current.status, 'recovery_required'); assert.equal(restored.state.queue.length, 1);
  await add(restored, { eventId: 'event-1' }); assert.equal(restored.state.queue.length, 1);
});
test('corrupt disk state fails without overwriting', t => {
  const dir = mkdtempSync(join(tmpdir(), 'jukebox-')); t.after(() => rmSync(dir, { recursive: true }));
  writeFileSync(join(dir, 'state.json'), '{bad'); assert.throws(() => new Store(dir));
});

test('playlist import respects per-user and total limits, preserves order and deduplicates delivery', async () => {
  let calls=0;const songs=Array.from({length:10},(_,i)=>({videoId:'dQw4w9WgXcQ',title:`song ${i+1}`}));
  const {engine}=setup({maxQueue:4,perUserLimit:3,youtube:{playlist:async()=>{calls++;return songs}}});
  engine.state.queue.push({id:'existing',title:'someone else',requestedBy:'other',expiresAt:999999});
  const command={text:'목록 https://youtube.com/playlist?list=PL1234567890abc 2',user:'listener',eventId:'playlist-event',space:'spaces/test'};
  const reply=await engine.command(command);assert.match(reply,/3곡/);assert.match(reply,/ 5/);
  assert.deepEqual(engine.state.queue.map(x=>x.title),['someone else','song 2','song 3','song 4']);
  assert.ok(engine.state.queue.slice(1).every(x=>x.requestedBy==='listener'&&x.requestSpace==='spaces/test'));
  await engine.command(command);assert.equal(calls,1);assert.equal(engine.state.queue.length,4);
  await assert.rejects(engine.command({...command,eventId:'another'}),{code:'QUEUE_FULL'});assert.equal(calls,1);
});
test('playlist failures and bad ranges leave queue unchanged; watch links remain single songs', async () => {
  const {engine}=setup({youtube:{playlist:async()=>{throw new AppError('PLAYLIST_EMPTY','empty')},resolve:async()=>({videoId:'dQw4w9WgXcQ',title:'single'})}});
  await assert.rejects(engine.command({text:'playlist https://youtube.com/playlist?list=PL1234567890abc'}),{code:'PLAYLIST_EMPTY'});assert.equal(engine.state.queue.length,0);
  await assert.rejects(engine.command({text:'목록 https://youtube.com/playlist?list=PL1234567890abc 101'}),{code:'PLAYLIST_START'});
  await engine.command({text:'추가 https://youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890abc'});assert.equal(engine.state.queue.length,1);
});
test('playlist supports direct add links, starts offline then advances through actual ended events', async () => {
  const songs=[{videoId:'dQw4w9WgXcQ',title:'one'},{videoId:'s7gef3SXSbY',title:'two'}];
  const {engine}=setup({youtube:{playlist:async()=>songs}});
  await engine.command({text:'추가 https://youtube.com/playlist?list=PL1234567890abc'});assert.equal(engine.state.current,null);assert.equal(engine.state.queue.length,2);
  await engine.heartbeat('client-1234');assert.equal(engine.state.current.title,'one');
  const sessionId=engine.state.current.sessionId;
  await engine.playerEvent({clientId:'client-1234',sessionId,event:'playing'});
  await engine.playerEvent({clientId:'client-1234',sessionId,event:'ended'});assert.equal(engine.state.current.title,'two');
});

test('large playlists cap each import at twenty and user quota rejects before network access', async () => {
  let calls=0;const {engine}=setup({youtube:{playlist:async()=>{calls++;return Array.from({length:100},(_,i)=>({videoId:'dQw4w9WgXcQ',title:`song ${i}`}));}}});
  const reply=await engine.command({text:'목록 https://youtube.com/playlist?list=PL1234567890abc',user:'test'});
  assert.equal(engine.state.queue.length,20);assert.match(reply,/ 21/);assert.ok(reply.length<1500);
  engine.perUserLimit=5;
  await assert.rejects(engine.command({text:'목록 https://youtube.com/playlist?list=PL1234567890abc',user:'test'}),{code:'USER_LIMIT'});assert.equal(calls,1);
});

test('shared snapshots exclude requester identity and request metadata while ownership enforcement remains internal', async () => {
  const {engine}=setup();
  await add(engine,{user:'users/private-listener',space:'spaces/private-room',thread:'spaces/private-room/threads/private'});
  const raw=engine.state.queue[0];assert.equal(raw.requestedBy,'users/private-listener');
  engine.state.history.push({...raw,status:'ended'});
  await engine.heartbeat('client-1234');
  const snapshot=engine.snapshot(), json=JSON.stringify(snapshot);
  assert.doesNotMatch(json,/private-listener|private-room|requestThread|requestedBy|requestSpace|addedAt/);
  assert.equal(snapshot.current.videoId,raw.videoId);assert.ok(snapshot.current.sessionId);
  assert.equal(snapshot.history[0].title,raw.title);assert.equal(engine.state.current.requestedBy,'users/private-listener');
  await add(engine,{user:'users/private-listener'});
  await assert.rejects(engine.command({text:'취소 1',user:'users/other'}),{code:'FORBIDDEN'});
});

test('volume commands are operator-only, bounded, and never dispatch queued tracks', async () => {
  const sent = [];
  let level = null;
  const adapter = {
    type: 'lounge',
    info: () => ({ type: 'lounge' }),
    volumeStatus: () => ({ level, waiting: false }),
    refreshVolume: async () => {},
    setVolume: async value => { sent.push(value); },
  };
  const { engine } = setup({ adapter });
  engine.dispatch = async () => assert.fail('Volume must not dispatch');
  engine.state.queue.push({ id: 'waiting' });
  const before = structuredClone(engine.state.queue);
  await assert.rejects(engine.command({ text: '볼륨 10', playbackControl: true }), { code: 'FORBIDDEN' });
  await assert.rejects(engine.command({ text: '볼륨 101', operator: true }), { code: 'VOLUME' });
  await assert.rejects(engine.command({ text: '볼륨 -5', operator: true }), { code: 'VOLUME_UNKNOWN' });
  level = 3;
  const command = { text: '볼륨 -5', operator: true, eventId: 'volume-event', user: 'users/test', space: 'spaces/test' };
  assert.match(await engine.command(command), /볼륨 0 변경 요청/);
  assert.match(await engine.command(command), /볼륨 0 변경 요청/);
  assert.deepEqual(sent, [0]);
  assert.deepEqual(engine.state.queue, before);
  assert.equal(engine.state.current, null);
  assert.equal(engine.state.outbox.length, 1);
  assert.equal(engine.state.outbox[0].text, engine.state.seen['volume-event'].reply);
});

test('recovery advances only the selected queued track while the failed track is unchanged', async () => {
  const played = [];
  const adapter = { type: 'lounge', info: () => ({ type: 'lounge' }), stop: async () => {},
    play: async track => { played.push(track.id); return { confirmed: false }; } };
  const { engine, store } = setup({ adapter });
  await add(engine);
  await add(engine);
  store.state.current.status = 'error';
  const { id: currentId } = store.state.current;
  const { id: nextId } = store.state.queue[0];
  const recovery = { currentId, nextId };
  await assert.rejects(engine.command({ text: '다음', recovery }), { code: 'FORBIDDEN' });
  await assert.rejects(engine.command({ text: '다음', operator: true, recovery: { currentId, nextId: 'changed' } }), { code: 'RECOVERY_CHANGED' });
  await engine.command({ text: '다음', operator: true, recovery });
  assert.deepEqual(played, [currentId, nextId]);
  assert.equal(store.state.current.status, 'sent_unconfirmed');
  await assert.rejects(engine.command({ text: '다음', operator: true, recovery }), { code: 'RECOVERY_CHANGED' });
});
