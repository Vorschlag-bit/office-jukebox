import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { Store, validateState } from './store.js';
import { YouTube } from './youtube.js';
import { Engine } from './engine.js';
import { createAdapter } from './adapters.js';
import { createServer } from './server.js';
import { AppsScriptWorker, validateBridge } from './apps-script.js';
import { check, AppError } from './util.js';
import { probe } from './probe.js';
import { acquireLock, atomicJson } from './persistence.js';
import { pairTvCode } from './lounge.js';
import { createInterface } from 'node:readline/promises';
import { assertRuntimeVersion, validLocalHostname } from './security.js';
import { publicQueueUrl } from './public-requests.js';
import { startBonjour } from './bonjour.js';


export function loadConfig(path) {
  const c = JSON.parse(readFileSync(path, 'utf8'));
  check(typeof c.adminToken === 'string' && c.adminToken.length >= 32 && c.adminToken.length <= 256 && !c.adminToken.includes('REPLACE'), 'CONFIG', 'init 명령으로 관리자 토큰을 생성하세요.');
  check(typeof c.playerToken === 'string' && c.playerToken.length >= 32 && c.playerToken.length <= 256 && c.playerToken !== c.adminToken && !c.playerToken.includes('RANDOM'), 'CONFIG', '서로 다른 32자 이상의 재생기 토큰이 필요합니다.');
  check(Number.isInteger(c.port) && c.port >= 0 && c.port <= 65535, 'CONFIG', '잘못된 포트 번호');
  check(typeof c.host === 'string' && c.adapter?.type, 'CONFIG', 'host와 adapter.type이 필요합니다.');
  check(c.lan === undefined || (c.lan && typeof c.lan.enabled === 'boolean'), 'CONFIG', 'lan.enabled는 true 또는 false여야 합니다.');
  check(c.lan?.hostnames === undefined || (Array.isArray(c.lan.hostnames) && c.lan.hostnames.length <= 5 && c.lan.hostnames.every(validLocalHostname)), 'CONFIG', 'lan.hostnames에는 실제 컴퓨터의 .local 이름을 최대 5개까지 지정하세요.');
  check(c.lan?.advertise === undefined || typeof c.lan.advertise === 'boolean', 'CONFIG', 'lan.advertise는 true 또는 false여야 합니다.');
  if (c.lan?.advertise) check(c.lan.enabled && c.lan.hostnames?.length && typeof c.lan.networkInterface === 'string' && /^[a-zA-Z0-9_.:-]{1,64}$/.test(c.lan.networkInterface), 'CONFIG', '이름 광고에는 LAN 공유, .local 이름과 네트워크 인터페이스가 필요합니다.');
  check(c.lan?.requests === undefined || (c.lan.requests && typeof c.lan.requests.enabled === 'boolean'), 'CONFIG', 'lan.requests.enabled는 true 또는 false여야 합니다.');
  if(c.lan?.requests?.enabled) check(c.lan.enabled && typeof c.lan.requests.secret === 'string' && c.lan.requests.secret.length >=32 && ![c.adminToken,c.playerToken,c.google?.sharedSecret].includes(c.lan.requests.secret),'CONFIG','웹 신청에는 별도 32자 이상의 세션 비밀이 필요합니다.');
  check(c.lan?.volume === undefined || typeof c.lan.volume?.enabled === 'boolean', 'CONFIG', 'lan.volume.enabled는 true 또는 false여야 합니다.');
  if (c.lan?.volume?.enabled) check(c.lan.enabled && c.lan.requests?.enabled, 'CONFIG', '공유 플리 볼륨에는 LAN 공유와 웹 신청 세션이 필요합니다.');
  check(c.background === undefined || (c.background && typeof c.background.enabled === 'boolean'), 'CONFIG', 'background.enabled는 true 또는 false여야 합니다.');
  check(c.tls === undefined || (c.tls && typeof c.tls.enabled === 'boolean'), 'CONFIG', 'tls.enabled는 true 또는 false여야 합니다.');
  check(c.search === undefined || (c.search && typeof c.search.enabled === 'boolean'), 'CONFIG', 'search.enabled는 true 또는 false여야 합니다.');
  if (c.tls?.enabled) {
    check(Number.isInteger(c.tls.port) && c.tls.port > 0 && c.tls.port <= 65535 && c.tls.port !== c.port, 'CONFIG', 'HTTPS 전용 포트가 필요합니다.');
    check(typeof c.tls.keyFile === 'string' && typeof c.tls.certFile === 'string', 'CONFIG', 'HTTPS 인증서 파일 경로가 필요합니다.');
  }
  check(Number.isInteger(c.maxQueue) && c.maxQueue > 0 && c.maxQueue <= 500 && Number.isInteger(c.queueTtlMs) && c.queueTtlMs >= 60000, 'CONFIG', '대기열 한도와 만료 시간을 확인하세요.');
  c.perUserLimit ??= 5; c.autoSkipUnplayable ??= true; c.handshakeTimeoutMs ??= 45000;
  check(Number.isInteger(c.perUserLimit) && c.perUserLimit >= 0 && c.perUserLimit <= 100, 'CONFIG', 'perUserLimit는 0~100 사이 정수여야 합니다.');
  check(typeof c.autoSkipUnplayable === 'boolean' && Number.isInteger(c.handshakeTimeoutMs) && c.handshakeTimeoutMs >= 15000 && c.handshakeTimeoutMs <= 300000, 'CONFIG', '재생 확인 제한과 영상 오류 처리 설정을 확인하세요.');
  if (c.google?.enabled) {
    check(c.google.memberPlaybackControls === undefined || typeof c.google.memberPlaybackControls === 'boolean', 'CONFIG', 'google.memberPlaybackControls는 true 또는 false여야 합니다.');
    check(Array.isArray(c.google.allowedSpaces) && c.google.allowedSpaces.length > 0 && c.google.allowedSpaces.every(x => typeof x === 'string' && /^spaces\/[A-Za-z0-9_-]+$/.test(x)), 'CONFIG', '허용 채팅방을 spaces/리소스ID 형식으로 지정하세요.');
    check(Array.isArray(c.google.operatorUsers) && c.google.operatorUsers.every(x => typeof x === 'string' && /^users\/[A-Za-z0-9_-]+$/.test(x)), 'CONFIG', '운영자는 users/리소스ID 형식으로 지정하세요. 이메일과 표시 이름은 사용할 수 없습니다.');
    validateBridge(c.google);
    check(c.google.sharedSecret !== c.adminToken && c.google.sharedSecret !== c.playerToken, 'CONFIG', 'Apps Script 공유 비밀은 관리자·재생기 토큰과 달라야 합니다.');
  }
  return c;
}
async function main() {
  assertRuntimeVersion();
  const base = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const configFile = resolve(process.env.JUKEBOX_CONFIG || `${base}/config.local.json`);
  if (process.argv[2] === 'init') {
    check(!existsSync(configFile), 'EXISTS', 'config.local.json이 이미 있습니다. 덮어쓰지 않았습니다.');
    const c = JSON.parse(readFileSync(`${base}/config.example.json`, 'utf8'));
    c.adminToken = randomBytes(32).toString('base64url'); c.playerToken = randomBytes(32).toString('base64url');
    c.google.sharedSecret = randomBytes(32).toString('base64url');
    mkdirSync(dirname(configFile), { recursive: true });
    writeFileSync(configFile, JSON.stringify(c, null, 2), { mode: 0o600, flag: 'wx' });
    console.log('config.local.json을 생성했습니다. 토큰은 이 파일에서 확인하세요.'); return;
  }
  check(existsSync(configFile), 'CONFIG', '먼저 node src/main.js init 을 실행하세요.');
  const config = loadConfig(configFile);
  const dataDirectory = resolve(dirname(configFile), config.dataDir || 'data');
  if (process.argv[2] === 'check-google') {
    check(config.google?.enabled, 'CONFIG', '먼저 Apps Script 연동 설정을 활성화하세요.');
    const worker = new AppsScriptWorker({ config: config.google });
    try { console.log(JSON.stringify(await worker.check(), null, 2)); } finally { worker.stop(); }
    return;
  }
  if (['pair-tv', 'use-browser', 'use-previous', 'restore-state'].includes(process.argv[2])) {
    const release = acquireLock(dataDirectory);
    try {
      if (process.argv[2] === 'restore-state') {
        const path = resolve(dataDirectory, 'state.json');
        check(existsSync(`${path}.bak`), 'BACKUP', '복구할 state.json.bak가 없습니다.');
        const state = validateState(JSON.parse(readFileSync(`${path}.bak`, 'utf8')));
        if (existsSync(path)) copyFileSync(path, `${path}.damaged-${Date.now()}.json`);
        atomicJson(path, state);
        console.log('백업을 복구했습니다. 기존 파일은 보존했습니다. 서버 재시작 후 현재 곡은 복구 명령을 기다립니다.');
        return;
      } else if (process.argv[2] === 'pair-tv') {
        check(process.stdin.isTTY, 'TV_CODE', '본인 TV의 유튜브 설정에서 TV 연결 코드를 확인한 뒤 터미널에서 직접 실행하세요. 코드가 로그에 남지 않도록 인수나 환경변수로 받지 않습니다.');
        const readline = createInterface({ input: process.stdin, output: process.stdout });
        let code;
        try { code = await readline.question('본인 TV 유튜브 앱의 숫자 TV 연결 코드: '); } finally { readline.close(); }
        const paired = await pairTvCode(code);
        config.previousAdapter = config.adapter; config.adapter = { type: 'lounge', experimental: true, ...paired };
      } else if (process.argv[2] === 'use-previous') {
        check(config.previousAdapter?.type, 'CONFIG', '이전 재생 방식이 없습니다.');
        const previous = config.adapter; config.adapter = config.previousAdapter; config.previousAdapter = previous;
      } else { config.previousAdapter = config.adapter; config.adapter = { type: 'browser' }; }
      atomicJson(configFile, config);
      console.log('재생 방식 설정을 저장했습니다. 서버를 시작하고 현장 재생을 검증하세요.');
    } finally { release(); }
    return;
  }
  if (['probe', 'fingerprint'].includes(process.argv[2])) {
    console.log(JSON.stringify(await probe(config.adapter, process.argv[2] === 'fingerprint'), null, 2)); return;
  }
  const savePairing = patch => {
    Object.assign(config.adapter, patch);
    atomicJson(configFile, config);
  };
  const adapter = createAdapter(config.adapter, { savePairing });
  if (process.argv[2] === 'doctor') {
    console.log(JSON.stringify({ node: process.version, adapter: adapter.info(), googleEnabled: !!config.google?.enabled, bind: `${config.host}:${config.port}`, hardwareVerified: false }, null, 2));
    console.log('이 진단은 설정 검사입니다. TV 연결·재생 성공을 의미하지 않습니다.'); return;
  }
  const release = acquireLock(dataDirectory);
  process.once('exit', release);
  const store = new Store(dataDirectory);
  const engine = new Engine({ store, youtube: new YouTube(config.search?.enabled === true ? config.youtubeApiKey : '', fetch, Date.now, { resolveTitles: !!config.resolveVideoTitles }), adapter, maxQueue: config.maxQueue, queueTtlMs: config.queueTtlMs, perUserLimit: config.perUserLimit, autoSkipUnplayable: config.autoSkipUnplayable, handshakeTimeoutMs: config.handshakeTimeoutMs, background: config.background });
  let worker, bonjour;
  const server = createServer({ engine, config, diagnostics: () => ({ google: worker ? worker.health : { enabled: false }, bonjour: bonjour ? bonjour.health : { enabled: false }, hardwareVerified: false }) });
  const secureServer = config.tls?.enabled ? createServer({ engine, config, diagnostics: () => ({ google: worker ? worker.health : { enabled: false }, bonjour: bonjour ? bonjour.health : { enabled: false }, hardwareVerified: false }), tls: { key: readFileSync(resolve(dirname(configFile), config.tls.keyFile)), cert: readFileSync(resolve(dirname(configFile), config.tls.certFile)) } }) : null;
  if (config.google?.enabled) {
    worker = new AppsScriptWorker({ config: config.google, engine, publicUrl: publicQueueUrl(config) });
  }
  let readyCount = 0, stopping = false;
  const ready = () => {
    if (++readyCount !== (secureServer ? 2 : 1) || stopping) return;
    void engine.start().catch(error => console.warn(`STARTUP_RECOVERY: ${error.code || 'TV_STATE_UNKNOWN'}. 대기열은 보존됐습니다.`));
    if (worker) void worker.start();
    if (config.lan?.advertise) {
      try { bonjour = startBonjour({ hostname: config.lan.hostnames[0], port: server.address().port, interfaceName: config.lan.networkInterface }); }
      catch { console.warn('BONJOUR_START: 이름 광고를 시작하지 못했습니다. 기존 주소로 서버는 사용할 수 있습니다.'); }
    }
  };
  server.listen(config.port, config.host, () => {
    console.log(`Office Jukebox: http://${config.host}:${server.address().port}`);
    console.log('관리 화면 / · 재생 화면 /player · 토큰은 config.local.json에서 확인');
    ready();
  });
  if (secureServer) secureServer.listen(config.tls.port, config.host, () => { console.log(`HTTPS 관리 포트: ${secureServer.address().port}`); ready(); });
  const watchdog = setInterval(() => { void engine.tick().catch(() => console.warn('STATE_WRITE: 저장소 상태를 확인하세요.')); }, 2000);
  watchdog.unref();
  const shutdown = () => { if(stopping) return; stopping = true; clearInterval(watchdog); bonjour?.stop(); worker?.stop(); adapter.close?.(); server.close(); secureServer?.close(); setTimeout(() => { server.closeAllConnections(); secureServer?.closeAllConnections(); release(); process.exit(process.exitCode || 0); }, 1000); };
  for (const listener of [server, secureServer].filter(Boolean)) listener.on('error', error => { console.error(error.code === 'EADDRINUSE' ? 'PORT_IN_USE: 포트가 이미 사용 중입니다.' : 'SERVER_ERROR: 서버를 시작하지 못했습니다.'); process.exitCode = 1; shutdown(); });
  process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e instanceof AppError ? `${e.code}: ${e.message}` : 'STARTUP: 시작하지 못했습니다. 설정 파일 형식·파일 권한·저장소 상태를 확인하세요.'); process.exitCode = 1; });
