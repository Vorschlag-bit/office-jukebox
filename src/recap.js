import { check } from './util.js';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';

const adjectives = '다정한 맑은 신나는 든든한 포근한 느긋한 상냥한 유쾌한 따뜻한 씩씩한 부지런한 명랑한 친절한 산뜻한 사랑스러운 싱그러운 활기찬 차분한 행복한 즐거운 멋진 기분좋은 용감한 편안한 정다운 근사한 고요한 은은한 발랄한 반가운 소중한 귀여운'.split(' ');
const animals = '수달 토끼 여우 판다 고래 펭귄 참새 다람쥐 강아지 고양이 햄스터 병아리 사슴 오리 북극곰 코알라 물개 돌고래 알파카 기린 고슴도치 너구리 앵무새 카피바라 해달 나비 비둘기 바다표범 부엉이 코끼리 제비 라쿤 고라니 청설모 호랑이 물총새 불곰 사막여우 수리부엉이 고니 얼룩말 망아지 기러기 다람쥐원숭이 박새 북극여우 치타 양 하늘다람쥐 거북이 나무늘보 미어캣 코끼리물범 오리너구리 금붕어 고래상어 바다사자 족제비 비버 친칠라 레서판다 반딧불이 두루미 표범'.split(' ');
const monthlyAnimals = [0,1].map(parity=>animals.filter((_,i)=>i%2===parity));
const offset = 9 * 3600000;
export function monthOf(now, delta = 0) {
  const date = new Date(now + offset);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0,7);
}
const key = (bucket,user) => createHmac('sha256',bucket.salt).update(user).digest('hex');

const digest = value => createHash('sha256').update(value).digest('hex');
const chatKey = (state,user) => key({salt:state.identitySalt ??= randomBytes(32).toString('hex')},user);
export function linked(state,user,now) {
  const link = state.links?.[digest(user)];
  return link?.until > now ? link : null;
}
function identity(state,user,now) {
  return user.startsWith('users/') ? chatKey(state,user) : linked(state,user,now)?.account || user;
}

export function registerCode(state,c,now) {
  if (!/^[a-f0-9]{64}$/.test(c.linkDigest) || c.at > now+60000 || c.at+300000 <= now) return;
  const codes = state.linkCodes ??= {};
  for (const [id,item] of Object.entries(codes)) if (item.until <= now) delete codes[id];
  if (codes[c.linkDigest] || Object.keys(codes).length>=500) return;
  const account = chatKey(state,c.user);
  for (const item of Object.values(codes)) if (item.account===account) item.used=true;
  codes[c.linkDigest]={account,until:c.at+300000};
}

export function unlinkBrowser(state,user) {
  if (state.links) delete state.links[digest(user)];
}

export function linkBrowser(state,user,code,now) {
  const item = state.linkCodes?.[digest(code)];
  check(item && !item.used && item.until>now,'LINK_CODE','코드가 아직 도착하지 않았거나 만료됐어요. 잠시 뒤 다시 시도해 주세요.',400);
  check(!linked(state,user,now),'LINK_EXISTS','이미 연결된 브라우저예요.',409);
  const links = state.links ??= {};
  for (const [id,link] of Object.entries(links)) if (link.until<=now) delete links[id];
  const oldest=monthOf(now,-11), current=monthOf(now);
  for (const [month,bucket] of Object.entries(state.recaps || {})) {
    if (month<oldest || month>current) continue;
    const from=key(bucket,user), to=key(bucket,item.account);
    if (bucket.people[from]) {
      const web=bucket.people[from];
      bucket.people[to]={name:web.name,count:web.count+(bucket.people[to]?.count ?? 0)};
      delete bucket.people[from];
    }
  }
  links[digest(user)]={account:item.account,until:now+90*86400000};
  item.used=true;
}

function nickname(bucket, month) {
  // Disjoint monthly pools prevent an accidental repeat even if the cookie changes.
  const pool = monthlyAnimals[Number(month.slice(-2)) % 2];
  const used = new Set(Object.values(bucket.people).map(p=>p.name));
  const size = adjectives.length * pool.length;
  const start = randomInt(size);
  for (let i=0; ; i++) {
    const n = (start+i)%size;
    const suffix = i < size ? '' : ' ' + (1 + Math.floor(i/size));
    const name = adjectives[Math.floor(n/pool.length)]+' '+pool[n%pool.length]+suffix;
    if (!used.has(name)) return name;
  }
}

const sumCounts = rows => Object.values(rows).reduce((total,row)=>total+row.count,0);
function mixed(bucket) {
  return bucket && !bucket.userOnly && sumCounts(bucket.songs)!==sumCounts(bucket.people);
}

export function recordPlay(state, track, now) {
  if (track.recapCounted || !/^(?:web-[A-Za-z0-9_-]+|users\/[A-Za-z0-9_-]+)$/.test(track.requestedBy || '') || ['background','external_tv'].includes(track.source)) return;
  const month = monthOf(now);
  const months = state.recaps ??= {};
  const oldest = monthOf(now,-11);
  for (const old of Object.keys(months)) if (old < oldest) delete months[old];
  const bucket = months[month] ??= {salt: randomBytes(32).toString('hex'), songs:{}, people:{}};
  // Older versions counted administrators only in the song totals. No per-song
  // attribution survives, so keep the original aggregate out of public charts.
  if (mixed(bucket)) {
    bucket.legacySongs=bucket.songs;
    bucket.songs={};
  }
  bucket.userOnly=true;
  const song = bucket.songs['v:'+track.videoId] ??= {videoId:track.videoId,title:track.title,count:0};
  if (song.title === 'YouTube '+track.videoId) song.title = track.title;
  song.count++;
  const person = bucket.people[key(bucket,identity(state,track.requestedBy,now))] ??= {name:nickname(bucket,month),count:0};
  person.count++;
  track.recapCounted = true;
}

function rank(rows) {
  rows.sort((a,b)=>b.count-a.count || (a.name??a.title).localeCompare(b.name??b.title,'ko') || (a.videoId||'').localeCompare(b.videoId||''));
  let position = 0;
  return rows.map((row,i)=>{
    if (!i || rows[i-1].count!==row.count) position=i+1;
    return {...row,rank:position};
  });
}

export function recap(state,now,month,user) {
  const months = Array.from({length:12},(_,i)=>monthOf(now,-i));
  if (!months.includes(month)) return null;
  const bucket = state.recaps?.[month];
  const incomplete=!!(bucket?.legacySongs || mixed(bucket));
  const songs = rank(Object.values(mixed(bucket)?{}:bucket?.songs||{}).map(({title,videoId,count})=>({title,videoId,count})));
  const people = rank(Object.values(bucket?.people||{}).map(({name,count})=>({name,count})));
  const mine = user && bucket && month===months[0] ? bucket.people[key(bucket,identity(state,user,now))]?.name : null;
  return {month,months,linked:!!(user && linked(state,user,now)),incomplete,total:sumCounts(people),songs,people,mine:mine||null};
}
