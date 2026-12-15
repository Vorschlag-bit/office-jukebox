// Optional, undocumented YouTube TV remote protocol. No cookies, downloads, or ad controls.
// Protocol references and their limitations are recorded in docs/NATIVE-TV.md.
import { randomUUID } from 'node:crypto';
import { AppError, check, boundedText } from './util.js';

const BASE = 'https://www.youtube.com/api/lounge';
export class LoungeFrames {
  constructor(onEvent, maxBytes = 1048576) { this.onEvent = onEvent; this.maxBytes = maxBytes; this.buffer = Buffer.alloc(0); this.expected = null; }
  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, Buffer.from(chunk)]);
    check(this.buffer.length <= this.maxBytes + 100, 'LOUNGE_SIZE', 'TV 이벤트 버퍼 크기 초과', 502);
    while (true) {
      if (this.expected === null) {
        const line = this.buffer.indexOf(10); if (line < 0) { check(this.buffer.length < 32, 'LOUNGE_FORMAT', 'TV 이벤트 길이 형식 오류', 502); return; }
        const header = this.buffer.subarray(0, line).toString('ascii').trim(); this.buffer = this.buffer.subarray(line + 1);
        if (!header) continue;
        check(/^\d{1,8}$/.test(header), 'LOUNGE_FORMAT', 'TV 이벤트 길이 형식 오류', 502);
        this.expected = Number(header);
        check(this.expected > 0 && this.expected <= this.maxBytes, 'LOUNGE_SIZE', 'TV 이벤트 크기 초과', 502);
      }
      if (this.buffer.length < this.expected) return;
      const content = this.buffer.subarray(0, this.expected); this.buffer = this.buffer.subarray(this.expected); this.expected = null;
      let rows; try { rows = JSON.parse(content.toString('utf8')); } catch { throw new AppError('LOUNGE_FORMAT', 'TV 이벤트 JSON 오류', 502); }
      check(Array.isArray(rows), 'LOUNGE_FORMAT', 'TV 이벤트 배열이 필요합니다.', 502);
      for (const row of rows) {
        if (!Array.isArray(row) || row.length !== 2 || !Number.isSafeInteger(Number(row[0])) || !Array.isArray(row[1]) || typeof row[1][0] !== 'string') continue;
        this.onEvent({ id: Number(row[0]), name: row[1][0], args: row[1].slice(1) });
      }
    }
  }
}
async function loungeResponse(path, params, { method = 'POST', fetcher = fetch, signal = AbortSignal.timeout(12000), stream = false } = {}) {
  let response;
  try {
    response = await fetcher(`${BASE}/${path}`, { method, signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://www.youtube.com' }, ...(method === 'POST' ? { body: new URLSearchParams(params).toString() } : {}) });
  } catch (e) { if (signal.aborted) throw signal.reason; throw new AppError('LOUNGE_NETWORK', '유튜브 TV 연결 실패', 502); }
  if (!response.ok) {
    await response.body?.cancel?.().catch(() => {});
    throw new AppError(response.status === 401 ? 'LOUNGE_AUTH' : response.status === 400 || response.status === 410 ? 'LOUNGE_SESSION' : 'LOUNGE_HTTP', `유튜브 TV 연결 응답 오류: HTTP ${response.status}`, 502);
  }
  return stream ? response : boundedText(response);
}
export async function pairTvCode(code, { fetcher = fetch } = {}) {
  const normalized = String(code).replace(/[\s-]/g, '');
  check(/^\d{8,20}$/.test(normalized), 'TV_CODE', '유튜브 앱의 숫자로 된 TV 연결 코드를 입력하세요. 로그인 활성화 코드와 다릅니다.');
  const raw = await loungeResponse('pairing/get_screen', { pairing_code: normalized }, { fetcher });
  let result; try { result = JSON.parse(raw); } catch { throw new AppError('TV_CODE', 'TV 코드 연결 응답 형식이 변경됐습니다.', 502); }
  check(typeof result.screen?.screenId === 'string' && result.screen.screenId.length > 0 && result.screen.screenId.length <= 1024 && typeof result.screen?.loungeToken === 'string' && result.screen.loungeToken.length > 0 && result.screen.loungeToken.length <= 8192, 'TV_CODE', 'TV 코드가 만료됐거나 연결할 수 없습니다. 새 코드를 확인하세요.');
  return { screenId: result.screen.screenId, loungeToken: result.screen.loungeToken, deviceName: String(result.screen.name || 'YouTube TV').slice(0, 100) };
}
export class LoungeClient {
  constructor(config, { fetcher = fetch, savePairing = () => {}, onEvent = () => {} } = {}) {
    Object.assign(this, { config, fetcher, savePairing, onEvent });
    this.remoteId = config.remoteId || randomUUID(); this.aid = -1; this.sid = null; this.gsession = null; this.offset = 0; this.rid = 1; this.epoch = 0;
    this.commands = Promise.resolve();
  }
  async refresh() {
    check(this.config.screenId, 'TV_NOT_PAIRED', '먼저 pair-tv 명령으로 본인의 TV를 연결하세요.');
    const raw = await loungeResponse('pairing/get_lounge_token_batch', { screen_ids: this.config.screenId }, { fetcher: this.fetcher });
    let data; try { data = JSON.parse(raw); } catch { throw new AppError('LOUNGE_FORMAT', '유튜브 TV 토큰 응답 오류', 502); }
    const screen = data.screens?.find(x => x.screenId === this.config.screenId);
    check(screen?.loungeToken, 'TV_NOT_PAIRED', 'TV 연결이 해제됐습니다. 새 TV 코드로 다시 연결하세요.');
    this.config.loungeToken = screen.loungeToken; this.config.remoteId = this.remoteId;
    this.savePairing({ loungeToken: screen.loungeToken, remoteId: this.remoteId });
  }
  consume(event) {
    if (event.id <= this.aid) return; // AID redelivery must never advance the queue twice.
    this.aid = event.id;
    if (event.name === 'c') this.sid = String(event.args[0] || '');
    if (event.name === 'S') this.gsession = String(event.args[0] || '');
    this.onEvent(event);
  }
  async connect() {
    if (this.sid && this.gsession) return;
    if (this.connecting) return this.connecting;
    this.connecting = (async () => {
      await this.refresh();
      this.epoch++; // Immediately invalidate any old backchannel still delivering frames.
      this.sid = null; this.gsession = null; this.aid = -1; this.offset = 0; this.rid = 1;
      const query = new URLSearchParams({ RID: String(this.rid++), VER: '8', CVER: '1', auth_failure_option: 'send_error' });
      const form = { app: 'web', 'mdx-version': '3', name: 'Office Jukebox', id: this.remoteId, device: 'REMOTE_CONTROL', capabilities: 'que,dsdtr,atp,vsp', magnaKey: 'cloudPairedDevice', ui: 'false', theme: 'cl', loungeIdToken: this.config.loungeToken };
      const text = await loungeResponse(`bc/bind?${query}`, form, { fetcher: this.fetcher });
      new LoungeFrames(event => this.consume(event)).push(Buffer.from(text));
      check(this.sid && this.gsession, 'TV_OFFLINE', 'TV 유튜브 앱의 연결을 확인할 수 없습니다. 앱을 열어 두세요.', 502);
      this.offset = 1;
    })().finally(() => { this.connecting = null; });
    return this.connecting;
  }
  params() { return { name: 'Office Jukebox', loungeIdToken: this.config.loungeToken, SID: this.sid, AID: String(this.aid), gsessionid: this.gsession, device: 'REMOTE_CONTROL', app: 'youtube-desktop', VER: '8', v: '2' }; }
  async command(name, values = {}, beforeSend) {
    const work = this.commands.then(async () => {
      await this.connect();
      beforeSend?.();
      const epoch = this.epoch;
      const query = new URLSearchParams({ ...this.params(), RID: String(this.rid++) });
      const form = { count: '1', ofs: String(this.offset++), req0__sc: name };
      for (const [key, value] of Object.entries(values)) form[`req0_${key}`] = String(value);
      try {
        const reply = await loungeResponse(`bc/bind?${query}`, form, { fetcher: this.fetcher });
        // Command responses can carry state events too, not just the streaming GET.
        if (epoch === this.epoch && /^\s*\d+\n/.test(reply)) new LoungeFrames(event => this.consume(event)).push(Buffer.from(reply));
      }
      catch (error) { if (epoch === this.epoch) this.sid = null; throw error; }
      // HTTP acceptance is not playback confirmation. Never blindly replay a timed-out command.
      return { confirmed: false };
    });
    this.commands = work.catch(() => {}); return work;
  }
  async poll(signal) {
    await this.connect();
    const epoch = this.epoch;
    const query = new URLSearchParams({ ...this.params(), RID: 'rpc', CI: '0', TYPE: 'xmlhttp' });
    try {
      const response = await loungeResponse(`bc/bind?${query}`, {}, { fetcher: this.fetcher, method: 'GET', signal, stream: true });
      const parser = new LoungeFrames(event => { if (epoch === this.epoch) this.consume(event); });
      if (!response.body?.getReader) { parser.push(Buffer.from(await boundedText(response))); return; }
      const reader = response.body.getReader();
      try {
        while (!signal.aborted) { const { value, done } = await reader.read(); if (done) return; parser.push(value); }
      } finally { await reader.cancel().catch(() => {}); }
    } catch (error) { if (!signal.aborted && epoch === this.epoch) this.sid = null; throw error; }
  }
}
export class LoungeAdapter {
  type = 'lounge';
  constructor(config, dependencies = {}) {
    check(config.experimental === true, 'LOUNGE_OPT_IN', 'TV 코드 제어는 비공식 프로토콜입니다. 안내를 확인하고 experimental을 켜세요.');
    this.config = config; this.listener = () => {}; this.target = null; this.lastCpn = null; this.online = false; this.retiredCpns = new Set();
    this.autoplayMode = 'UNKNOWN'; this.policyError = null; this.statusQueries = 0; this.identityQueries = 0; this.identityCandidate = null; this.identityConflict = null; this.staleVideoIds = new Set();
    this.client = dependencies.client || new LoungeClient(config, { ...dependencies, onEvent: event => this.handle(event) });
    this.client.onEvent = event => this.handle(event);
    this.controller = new AbortController();
    this.now = dependencies.now || Date.now;
    this.lastObservationAt = null;
    this.lastStatusError = null;
    this.lastStatusResponse = null;
  }
  setListener(listener) { this.listener = listener; }
  volumeStatus() {
    const pending = this.volumeRequest;
    const observed = this.volumeObservation;
    const fresh = this.client.sid && observed && observed.epoch === this.client.epoch && this.now() - observed.at < 60000;
    const waiting = !!pending && this.now() - pending.at < 10000;
    return { level: fresh ? observed.level : null, muted: fresh ? observed.muted : null,
      requested: pending?.level ?? null, waiting };
  }
  async refreshVolume() {
    this.startMonitoring();
    await this.client.command('getVolume');
  }
  async setVolume(level, relative = false) {
    const observation = this.volumeObservation;
    this.startMonitoring();
    await this.client.command('setVolume', { volume: level }, () => {
      check(!relative || observation === this.volumeObservation && this.volumeStatus().level !== null,
        'VOLUME_UNKNOWN', '볼륨 기준값이 바뀌었어요. 현재 볼륨을 다시 조회하세요.', 409);
      this.volumeObservation = null;
      this.volumeRequest = { level, at: this.now() };
    });
    // Some receivers only report their value when queried. Never resend the write.
    void this.refreshVolume().catch(() => {});
  }
  info() { return { type: this.type, nativeApp: true, automaticQueue: true, verification: 'video-id-and-playback-nonce', experimental: true, online: this.online, autoplayMode: this.autoplayMode, policyError: this.policyError, statusQueries: this.statusQueries, lastStatusError: this.lastStatusError, lastStatusResponse: this.lastStatusResponse, lastObservationAt: this.lastObservationAt, identityConflict: !!this.identityConflict, identitySource: this.identityConflict ? 'queried-subtitles-track' : 'now-playing' }; }
  emit(event, extra = {}) { if (this.target) this.listener({ sessionId: this.target.sessionId, videoId: this.target.videoId, event, ...extra }); }
  async disableAutoplay() {
    if (this.autoplayRequest) return this.autoplayRequest;
    this.autoplayRequest = this.client.command('setAutoplayMode', { autoplayMode: 'DISABLED' }).then(() => { this.policyError = null; }).catch(error => { this.policyError = error.code || 'AUTOPLAY_POLICY'; throw error; }).finally(() => { this.autoplayRequest = null; });
    return this.autoplayRequest;
  }
  startMonitoring() {
    if (!this.monitoring) { this.monitoring = true; void this.monitor(); }
    if (!this.statusTimer) {
      this.statusTimer = setInterval(() => { void this.requestStatus(); }, 3000);
      this.statusTimer.unref();
    }
  }
  async requestStatus() {
    if (this.statusRequest) return this.statusRequest;
    if (!this.target || this.controller.signal.aborted) return;
    const queryId = ++this.statusQueries;
    this.statusRequest = (async () => {
      const now = this.now();
      if (this.client.sid && now - Math.max(this.lastObservationAt ?? 0, this.observationWindowAt ?? now) >= 45000) {
        // A bind can acknowledge commands even when its playback events stop.
        // Renew only the observation session; never resend playback commands.
        this.online = false;
        this.lastStatusError = 'TV_STATUS_SILENT';
        this.emit('offline');
        this.client.sid = null;
        this.observationWindowAt = now;
      }
      if (queryId % 3 === 1) {
        this.identityQueries++;
        try { await this.client.command('getSubtitlesTrack'); }
        catch (error) { this.lastStatusError = error.code || 'TV_STATUS_QUERY'; }
      }
      const target = this.target;
      if (!target) return;
      await this.client.command('getNowPlaying', {}, () => {
        target.statusQueryEpoch = this.client.epoch;
        target.statusQueryId = queryId;
      });
    })().catch(error => {
      this.lastStatusError = error.code || 'TV_STATUS_QUERY';
    }).finally(() => { this.statusRequest = null; });
    return this.statusRequest;
  }
  protectingReturn(target) {
    return target.returnUntil > this.now() && !target.playing && !target.finished && !target.adActive;
  }
  confirmDisplacement(sessionId, videoId) {
    const target = this.target;
    const hint = this.identityCandidate;
    return target?.sessionId === sessionId && this.protectingReturn(target) &&
      target.epoch === this.client.epoch && target.displacedBy === videoId &&
      hint?.epoch === this.client.epoch && hint.videoId === videoId && hint.confirmations >= 2;
  }
  handle(event) {
    if (this.controller.signal.aborted) return;
    if (event.name === 'onVolumeChanged') {
      const payload = event.args[0];
      const value = payload?.volume;
      if (!(typeof value === 'number' || typeof value === 'string' && /^\d{1,3}$/.test(value))) return;
      const level = Number(value);
      if (!Number.isInteger(level) || level < 0 || level > 100) return;
      const muted = payload.muted === true || payload.muted === 'true' ? true
        : payload.muted === false || payload.muted === 'false' ? false : null;
      this.volumeObservation = { level, muted, at: this.now(), epoch: this.client.epoch };
      if (this.volumeRequest?.level === level) this.volumeRequest = null;
      return;
    }
    if (event.name === 'onAutoplayModeChanged') {
      this.autoplayMode = event.args[0]?.autoplayMode === 'DISABLED' ? 'DISABLED' : event.args[0]?.autoplayMode === 'ENABLED' ? 'ENABLED' : 'UNKNOWN';
      if (this.autoplayMode === 'ENABLED' && this.target && !this.target.observing && !this.identityConflict) void this.disableAutoplay().catch(() => {});
      return;
    }
    if (event.name === 'loungeScreenDisconnected') { this.online = false; this.volumeObservation = null; this.emit('offline'); this.client.sid = null; return; }
    const target = this.target, payload = event.args[0];
    // AID restarts at zero after a new BrowserChannel session. Old sessions are
    // already fenced by LoungeClient. Do not discard the new session forever.
    if (target && target.epoch !== this.client.epoch) { target.returnUntil = null; target.epoch = this.client.epoch; target.afterAid = -1; target.idleQuery = null; target.liveEpoch = null; target.selectedInEpoch = false; target.adActive = false; }
    if (!target || !payload || typeof payload !== 'object' || event.id <= target.afterAid) return;
    // Ads can report their own video ID and nonce or reuse the requested
    // video ID. Neither is evidence of a selection or of music playback.
    if (event.name === 'adPlaying' || event.name === 'onAdStateChange') {
      const state = Number(payload.adState);
      target.adActive = ![0, -1].includes(state);
      // A receiver reporting ads is online, but has not confirmed the song.
      if (Number.isInteger(state)) this.recordObservation();
      target.idleQuery = null;
      this.identityCandidate = null;
      return;
    }
    if (target.adActive) return;
    if (event.name === 'playlistModified') {
      // The receiver can identify the selected item without reporting playback.
      // This is context for a later idle snapshot, never proof of playing.
      target.selectedInEpoch = payload.videoId === target.videoId;
      target.idleQuery = null;
      return;
    }
    if (event.name === 'onSubtitlesTrackChanged') {
      const video = payload.videoId;
      if (this.identityQueries < target.firstIdentityQuery) return;
      if (!this.identityQueries || !/^[A-Za-z0-9_-]{11}$/.test(video || '')) return;
      let hint = this.identityCandidate;
      if (!hint || hint.videoId !== video || hint.epoch !== this.client.epoch) hint = {videoId: video, epoch: this.client.epoch, query: this.identityQueries, confirmations: 1};
      else if (hint.query !== this.identityQueries) { hint.query = this.identityQueries; hint.confirmations++; }
      this.identityCandidate = hint;
      if (hint.confirmations >= 2) this.recordObservation();
      if (hint.confirmations < 2 || video === target.videoId) return;
      if (video === target.previousVideoId && target.previousReportEpoch !== this.client.epoch) return;
      // During a handoff, subtitle context alone must not replace the return song.
      if (target.finished || this.protectingReturn(target)) return;
      // A receiver may retain a stale nowPlaying item while its explicitly
      // queried subtitle context follows the visible video. Identity only:
      // never reuse the other video's clock, nonce, end or playing state.
      const observationSessionId = randomUUID();
      this.retireNonce(target.cpn);
      this.staleVideoIds.add(target.videoId);
      if(this.staleVideoIds.size>16)this.staleVideoIds.delete(this.staleVideoIds.values().next().value);
      this.identityConflict = {staleVideoId: target.videoId, visibleVideoId: video};
      this.emit('identity', {observedVideoId: video, observationSessionId});
      this.target = {sessionId: observationSessionId, videoId: video, afterAid: event.id, epoch: this.client.epoch, previousCpn: null, cpn: null, playing: false, finished: false, observing: true};
      return;
    }
    const state = typeof payload.state === 'number' || typeof payload.state === 'string' && /^-?\d+$/.test(payload.state)
      ? Number(payload.state) : NaN;
    let nonceChanged = false;
    if (event.name === 'nowPlaying') {
      const empty = Object.keys(payload).length === 0;
      const noVideo = payload.videoId === '' || payload.videoId === undefined;
      const noNonce = payload.cpn === '' || payload.cpn === undefined;
      if (!empty && noVideo && noNonce && typeof payload.listId === 'string' && Object.keys(payload).length === 1) {
        // A playlist identifier alone says nothing about current playback.
        this.lastStatusResponse = 'playlist_only';
        target.idleQuery = null;
        return;
      }
      this.lastStatusResponse = empty ? 'empty' : 'playback_fields';
      const endedState = state === 0;
      const sawPlaying = target.playing && target.liveEpoch === this.client.epoch;
      const matchingVideo = payload.videoId === target.videoId;
      if (target.finished && !matchingVideo) return;
      const matchingTerminal = matchingVideo && !sawPlaying && typeof payload.cpn === 'string' &&
        payload.cpn.length > 0 && payload.cpn.length <= 256 && payload.cpn !== target.previousCpn &&
        !this.retiredCpns.has(payload.cpn) && (!target.cpn || target.cpn === payload.cpn);
      const explicitIdle = endedState && (noNonce && (noVideo && !this.identityConflict || matchingVideo && (sawPlaying || target.observing)) ||
        matchingTerminal && (target.observing || target.cpn === payload.cpn));
      if (explicitIdle || empty && !this.identityConflict) {
        // A receiver can explicitly report state=0 after reconnecting without
        // repeating playing or including a nonce. Require two fresh queries.
        // An empty object alone still needs positive selection/playback context.
        const idleContext = ![2, 3].includes(target.lastState) && (
          explicitIdle && (target.observing || sawPlaying || target.selectedInEpoch || matchingTerminal) ||
          target.lastState === 1 && sawPlaying || target.selectedInEpoch && target.lastState === undefined);
        if (target.statusQueryEpoch === this.client.epoch && idleContext && !target.finished) {
          const terminalNonce = matchingTerminal ? payload.cpn : null;
          if (target.idleQuery?.nonce === terminalNonce && target.statusQueryId > target.idleQuery.query) {
            target.finished = true;
            this.recordObservation();
            this.emit('idle', { verifiedObservation: true });
          } else if (target.idleQuery?.nonce !== terminalNonce) {
            target.idleQuery = { query: target.statusQueryId, nonce: terminalNonce };
          }
        }
        return;
      }
      if (this.identityConflict && payload.videoId !== target.videoId && (!payload.videoId || this.staleVideoIds.has(payload.videoId))) return;
      if (payload.cpn && (payload.cpn === target.previousCpn || payload.cpn !== target.cpn && this.retiredCpns.has(payload.cpn))) return;
      const validPlayback = typeof payload.cpn === 'string' && payload.cpn.length > 0 && payload.cpn.length <= 256 && [1, 2, 3].includes(state);
      // The preceding video can reappear with a different nonce. Require
      // separate subtitle evidence before accepting it as a new selection.
      if (target.previousVideoId && payload.videoId === target.previousVideoId && !matchingVideo) {
        if (validPlayback) target.previousReportEpoch = this.client.epoch;
        return;
      }
      if (this.protectingReturn(target)) {
        target.displacedBy = null;
        if (validPlayback && ((matchingVideo && state === 1) || state === 2)) target.returnUntil = null;
        else if (validPlayback && state === 1 && /^[A-Za-z0-9_-]{11}$/.test(payload.videoId)) {
          target.displacedBy = payload.videoId;
          if (this.confirmDisplacement(target.sessionId, payload.videoId)) {
            this.emit('returnDisplaced', { verifiedObservation: true, observedVideoId: payload.videoId });
          }
          return;
        }
      }
      if (this.identityConflict && matchingVideo && validPlayback) this.identityConflict = null;
      target.idleQuery = null;
      if (payload.videoId && payload.videoId !== target.videoId) target.selectedInEpoch = false;
      if (/^[A-Za-z0-9_-]{11}$/.test(payload.videoId || '') && validPlayback && (target.playing || target.observing) && payload.videoId !== target.videoId) {
        // Rebase observation only. Never play, seek or consume a queued request.
        this.retireNonce(target.cpn);
        const observationSessionId = randomUUID();
        this.identityCandidate = null;
        this.emit('external', { verifiedObservation: true, observedVideoId: payload.videoId, observationSessionId, observedState: state, ...this.position(payload) });
        this.target = { sessionId: observationSessionId, videoId: payload.videoId, afterAid: event.id - 1, epoch: this.client.epoch, previousCpn: null, cpn: payload.cpn, playing: false, finished: false, observing: true };
        this.handle(event); return;
      }
      if (payload.videoId !== target.videoId || typeof payload.cpn !== 'string' || !payload.cpn || payload.cpn.length > 256) return;
      if (target.cpn && payload.cpn !== target.cpn) {
        if (!validPlayback) return;
        // A new nonce for the same video does not change who requested it.
        this.retireNonce(target.cpn);
        nonceChanged = true;
        target.playing = false;
        target.liveEpoch = null;
        target.finished = false;
      }
      target.cpn = payload.cpn;
    } else if (event.name !== 'onStateChange') return;
    // onStateChange lacks videoId. Only a matching playback nonce may complete this request.
    if (!Number.isInteger(state) || !target.cpn || payload.cpn !== target.cpn || (payload.videoId && payload.videoId !== target.videoId)) return;
    this.recordObservation();
    const progress = this.position(payload);
    if (Object.keys(progress).length) this.emit('position', { verifiedObservation: true, ...progress });
    target.lastState = state; target.idleQuery = null;
    if (state === 1) { target.playing = true; target.liveEpoch = this.client.epoch; this.online = true; this.lastCpn = target.cpn; this.emit('playing', { verifiedObservation: true }); }
    else if (state === 2 && (target.observing || nonceChanged)) { this.online = true; this.emit('paused', { verifiedObservation: true }); }
    else if (state === 2 && target.playing) this.emit('paused');
    else if (state === 3 && (target.playing || nonceChanged)) this.emit('buffering');
    else if (state === 0 && target.playing && target.liveEpoch === this.client.epoch && !target.finished) { target.finished = true; this.emit('ended', { verifiedObservation: true }); }
  }
  recordObservation() {
    this.lastObservationAt = this.now();
    this.lastStatusError = null;
  }
  retireNonce(nonce) {
    if (!nonce) return;
    this.retiredCpns.add(nonce);
    if (this.retiredCpns.size > 64) this.retiredCpns.delete(this.retiredCpns.values().next().value);
  }
  position(payload) {
    const value = key => (typeof payload[key] === 'string' || typeof payload[key] === 'number') && String(payload[key]).trim() !== '' && Number.isFinite(Number(payload[key])) && Number(payload[key]) >= 0 && Number(payload[key]) <= 604800 ? Number(payload[key]) : undefined;
    return Object.fromEntries(Object.entries({positionSeconds: value('currentTime'), durationSeconds: value('duration')}).filter(([,value])=>value !== undefined));
  }
  async play(track, { protectReturn = false } = {}) {
    check(!this.controller.signal.aborted, 'ADAPTER_CLOSED', '종료 중인 재생기입니다.');
    await this.client.connect();
    check(!this.controller.signal.aborted, 'ADAPTER_CLOSED', '종료 중인 재생기입니다.');
    await this.disableAutoplay();
    this.identityConflict = null; this.identityCandidate = null;
    this.observationWindowAt = this.now();
    this.target = { sessionId: track.sessionId, videoId: track.videoId, previousVideoId: track.previousVideoId ?? this.target?.videoId, afterAid: this.client.aid, epoch: this.client.epoch, previousCpn: this.lastCpn, cpn: null, playing: false, finished: false };
    if (protectReturn) {
      this.target.returnUntil = this.now() + 30000;
      this.target.firstIdentityQuery = this.identityQueries + 1;
    }
    const result = await this.client.command('setPlaylist', { videoId: track.videoId, videoIds: track.videoId, currentIndex: 0, currentTime: Number.isFinite(track.resumePositionSeconds) && track.resumePositionSeconds >= 0 && track.resumePositionSeconds <= 604800 ? track.resumePositionSeconds : 0 });
    this.startMonitoring();
    await this.disableAutoplay().catch(() => {});
    void this.requestStatus();
    return result;
  }
  async attach(track) {
    check(!this.controller.signal.aborted, 'ADAPTER_CLOSED', '종료 중인 재생기입니다.');
    // Install the target before binding so initial playback events can be observed.
    // Both monitoring paths retry even if the first bind fails.
    this.observationWindowAt = this.now();
    this.target = { sessionId: track.sessionId, videoId: track.videoId, previousVideoId: track.previousVideoId, afterAid: this.client.aid, epoch: this.client.epoch, previousCpn: null, cpn: null, playing: false, finished: false, observing: true };
    this.startMonitoring();
    await this.requestStatus();
  }
  async monitor() {
    let backoff = 1000;
    while (!this.controller.signal.aborted) {
      const epoch = this.client.epoch;
      const timeout = AbortSignal.timeout(45000);
      try { await this.client.poll(AbortSignal.any([this.controller.signal, timeout])); backoff = 1000; }
      catch {
        if (this.controller.signal.aborted) break;
        if (!timeout.aborted) { this.online = false; this.emit('offline'); if (epoch === this.client.epoch) this.client.sid = null; backoff = Math.min(backoff * 2, 30000); }
      }
      if (!this.controller.signal.aborted) await new Promise(resolve => { const timer = setTimeout(resolve, backoff); const abort = () => { clearTimeout(timer); resolve(); }; this.controller.signal.addEventListener('abort', abort, { once: true }); setTimeout(() => this.controller.signal.removeEventListener('abort', abort), backoff + 1).unref(); });
    }
    this.monitoring = false;
  }
  async pause() { return this.client.command('pause'); }
  async resume() { return this.client.command('play'); }
  async stop() { const result = await this.client.command('pause'); this.target = null; return result; }
  close() { this.target = null; clearInterval(this.statusTimer); this.controller.abort(); }
}
