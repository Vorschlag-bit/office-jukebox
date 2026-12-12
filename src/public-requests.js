import { monthOf, linked, linkBrowser, unlinkBrowser } from './recap.js';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { check, equalSecret, videoId } from './util.js';
import { validLocalHostname } from './security.js';
import { playlistId } from './youtube.js';

export function publicQueueUrl(config) {
  const host=config.lan?.enabled && config.lan.hostnames?.[0];
  return validLocalHostname(host) ? `http://${host.toLowerCase()}:${config.port}/queue` : null;
}
export function createPublicRequests({engine,config,now=Date.now}) {
  const enabled=()=>config.lan?.enabled===true && config.lan.requests?.enabled===true;
  const volumeEnabled = () => enabled() && config.lan.volume?.enabled === true && typeof engine.adapter.volumeStatus === 'function';
  const sessions=new Map(),limits=new Map();let globalSearch={since:now(),count:0};
  const sign=value=>createHmac('sha256',config.lan.requests.secret).update(value).digest('base64url');
  const limit=(key,max,window,message='신청 또는 검색이 잠시 많아요. 조금 뒤 다시 시도해 주세요.')=>{const time=now();let bucket=limits.get(key);if(!bucket||time-bucket.since>=window)bucket={since:time,count:0};check(bucket.count<max,'REQUEST_LIMIT',message,429);bucket.count++;limits.set(key,bucket);if(limits.size>2000)limits.delete(limits.keys().next().value);};
  function cookieIdentity(req) {
    const values=String(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('jukebox-requester='));
    if (values.length!==1) return null;
    const [id,signature,extra]=values[0].slice(18).split('.');
    if (extra!==undefined || !/^[a-f0-9]{32}$/.test(id)) return null;
    if (linked(engine.state,'web-'+sign(id),now())) {
      return equalSecret(signature,sign('linked:'+id)) ? id : null;
    }
    // Upgrade a still-valid monthly cookie without changing the anonymous ID.
    if (equalSecret(signature,sign(monthOf(now())+':'+id))) return id;
    const expiry=signature?.split('_',1)[0];
    if (!/^\d{13}$/.test(expiry) || Number(expiry)<=now()) return null;
    return equalSecret(signature,expiry+'_'+sign('guest:'+expiry+':'+id)) ? id : null;
  }
  function available(){check(enabled(),'NOT_FOUND','웹 신청이 꺼져 있습니다.',404);}
  function setCookie(req,res,id) {
    const link=linked(engine.state,'web-'+sign(id),now());
    const ttl=link?Math.ceil((link.until-now())/1000):365*86400;
    const expiry=now()+ttl*1000;
    const signature=link?sign('linked:'+id):expiry+'_'+sign('guest:'+expiry+':'+id);
    res.setHeader('Set-Cookie', 'jukebox-requester='+id+'.'+signature+'; Path=/api/public; HttpOnly; SameSite=Strict; Max-Age='+ttl+(req.socket.encrypted?'; Secure':''));
  }
  function session(req,res){
    available();check(!req.headers['sec-fetch-site']||['same-origin','none'].includes(req.headers['sec-fetch-site']),'ORIGIN','음악방 페이지에서 신청창을 열어 주세요.',403);
    for(const[id,s]of sessions)if(s.expires<=now())sessions.delete(id);
    let id=cookieIdentity(req)||randomBytes(16).toString('hex'),s=sessions.get(id);
    if(!s){check(sessions.size<500,'REQUEST_BUSY','신청창이 많아요. 잠시 후 다시 열어 주세요.',503);s={csrf:randomBytes(24).toString('base64url'),expires:now()+12*3600000};sessions.set(id,s);}
    setCookie(req,res,id);
    return {linked:!!linked(engine.state,'web-'+sign(id),now()),chatEnabled:config.google?.enabled===true,csrfToken:s.csrf,searchEnabled:!!engine.youtube.key,perUserLimit:engine.perUserLimit};
  }
  async function request(req,body,res){
    available();check(req.headers.origin===`${req.socket.encrypted?'https':'http'}://${req.headers.host}`,'ORIGIN','다른 사이트에서 신청할 수 없습니다.',403);
    const id=cookieIdentity(req),session=id&&sessions.get(id);check(session&&session.expires>now()&&equalSecret(req.headers['x-jukebox-csrf'],session.csrf),'REQUEST_SESSION','신청창 연결이 만료됐어요. 다시 연결한 뒤 시도해 주세요.',401);
    check(body&&['search','add','playlist','select','volume','link','unlink'].includes(body.action),'REQUEST_ACTION','공유 플리에서 지원하지 않는 요청입니다.');
    check(typeof body.requestId==='string'&&/^[a-f0-9]{32}$/.test(body.requestId),'REQUEST_ID','신청 식별자를 확인해 주세요.');
    const user='web-'+sign(id);
    if (body.action==='unlink') {
      return engine.serial(async()=>{
        check(linked(engine.state,user,now()),'NOT_LINKED','연결된 계정이 없어요.',409);
        unlinkBrowser(engine.state,user);
        engine.store.save();
        sessions.delete(id);
        return {linked:false};
      });
    }
    if (body.action==='link') {
      limit('link:'+req.socket.remoteAddress,10,60000);
      limit('link:total',60,60000);
      check(typeof body.code==='string' && /^(?:[A-F0-9]{12}|[A-F0-9]{32})$/.test(body.code),'LINK_CODE','12자리 코드를 확인해 주세요.');
      return engine.serial(async()=>{
        linkBrowser(engine.state,user,body.code,now());
        session.csrf=randomBytes(24).toString('base64url');
        engine.store.save();
        setCookie(req,res,id);
        return {linked:true,csrfToken:session.csrf};
      });
    }
    let eventId=user+'-'+body.requestId;
    if (body.action === 'volume') {
      check(volumeEnabled(), 'NOT_FOUND', '공유 플리 볼륨이 꺼져 있습니다.', 404);
      const isLevel = value => Number.isInteger(value) && value >= 0 && value <= 100;
      const absolute = body.step === undefined;
      check(absolute ? isLevel(body.level) && isLevel(body.expectedLevel) : body.level === undefined && [0, -5, 5].includes(body.step),
        'VOLUME', '볼륨을 0~100 사이 값으로 설정하거나 5씩 조절해 주세요.');
      eventId = user + '-volume-' + body.requestId;
      const previous = engine.state.seen[eventId];
      if (previous) return { text: previous.reply };
      const message = '볼륨 요청이 많아요. 잠시 후 다시 시도해 주세요.';
      limit('volume:' + (req.socket.remoteAddress || 'unknown'), 8, 60000, message);
      limit('volume:total', 20, 60000, message);
      const text = absolute ? '볼륨 ' + body.level : body.step === 0 ? '볼륨' : body.step < 0 ? '볼륨 -5' : '볼륨 +5';
      return { text: await engine.command({ text, user, eventId, volumeControl: true, expectedVolume: body.expectedLevel }) };
    }
    if(body.action==='select'){
      check(Number.isInteger(body.index)&&body.index>=1&&body.index<=10&&typeof body.selectionId==='string'&&/^[a-f0-9-]{36}$/.test(body.selectionId),'CHOICE','검색 결과에서 노래를 골라 주세요.');
      eventId=user+'-choice-'+body.selectionId+'-'+body.index;
    }
    // A completed retry is answered before quotas or candidate state are touched.
    const previous=engine.state.seen[eventId];if(previous?.publicResult)return structuredClone(previous.publicResult);
    const ip=req.socket.remoteAddress||'unknown';
    if(body.action!=='search')limit('post:'+ip,8,60000);
    let text;
    if(body.action==='select'){
      const search=session.search;
      check(search?.selectionId===body.selectionId&&search.expiresAt>now(),'CHOICE_EXPIRED','검색 결과가 만료됐어요. 같은 곡명으로 다시 검색해 주세요.',409);
      const song=search.choices[body.index-1];check(song,'CHOICE','검색 결과에서 노래를 골라 주세요.');
      return engine.command({text:'선택 '+body.index,user,eventId,includeChoices:true},{videoId:song.videoId,title:song.title,source:'search'});
    }else{
      check(typeof body.query==='string'&&body.query.trim().length>0&&body.query.length<=300&&!/[\r\n]/.test(body.query),'QUERY','링크 또는 곡명을 1~300자로 입력해 주세요.');const query=body.query.trim();
      if(body.action==='search'){
        check(engine.youtube.key,'YOUTUBE_KEY','곡명 검색이 아직 연결되지 않았어요. YouTube 링크로 신청해 주세요.');
        check(!/^https?:\/\//i.test(query),'QUERY','검색할 가수와 곡명을 입력해 주세요. 링크는 링크 신청을 이용해 주세요.');
        if(session.search?.requestId===body.requestId&&session.search.expiresAt>now())return session.search;
        let pending=session.pendingSearch;
        if(pending?.requestId!==body.requestId){
          limit('search:'+ip,12,3600000);if(now()-globalSearch.since>=3600000)globalSearch={since:now(),count:0};check(globalSearch.count<30,'SEARCH_LIMIT','웹 검색 요청이 많아요. 잠시 링크 신청을 이용해 주세요.',429);globalSearch.count++;
          session.search=null;
          pending={requestId:body.requestId,promise:engine.youtube.search(query,engine.adapter.type==='browser',10)};
          session.pendingSearch=pending;
        }
        try {
          const songs=await pending.promise;
          if(session.pendingSearch===pending){
            const choices=songs.slice(0,10).map(({videoId,title,channelTitle})=>({videoId,title,channelTitle}));
            session.search={requestId:body.requestId,selectionId:randomUUID(),expiresAt:now()+300000,choices};
          }
          check(session.search?.requestId===body.requestId,'SEARCH_REPLACED','새 검색 결과를 사용해 주세요.',409);
          return session.search;
        } finally {
          if(session.pendingSearch===pending)session.pendingSearch=null;
        }
      }else{let parsed;try{parsed=new URL(query);}catch{}check(parsed&&!parsed.username&&!parsed.password&&!parsed.port,'URL','올바른 HTTPS YouTube 링크를 입력해 주세요.');check(/^https:\/\//i.test(query) && (body.action==='playlist'?!!playlistId(query):!!videoId(query)),'URL','올바른 HTTPS YouTube 영상 또는 재생목록 링크를 입력해 주세요.');text=(body.action==='playlist'?'목록 ':'추가 ')+query;}
    }
    return engine.command({text,user,eventId,includeChoices:true});
  }
  function viewer(req) {
    const id = enabled() && cookieIdentity(req);
    return id ? 'web-'+sign(id) : null;
  }
  return {enabled,volumeEnabled,session,request,viewer};
}
