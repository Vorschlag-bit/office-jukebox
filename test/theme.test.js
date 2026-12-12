import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import{readFileSync}from'node:fs';
function fixture(saved='usagi',blocked=false){const values=new Map([['jukebox-theme',saved]]),events={},elements=new Map();const el=id=>{if(!elements.has(id))elements.set(id,{textContent:'',src:'',attributes:{},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];}});return elements.get(id);};const buttons=['usagi','chiikawa','hachiware','kurimanju','shisa','rakko'].map(name=>({attributes:{'data-theme-pick':name},setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k];},addEventListener(k,fn){this[k]=fn;}}));const iframe=el('embedded-player');iframe.src='/player';const context=vm.createContext({document:{body:el('body'),title:'',getElementById:el,querySelector:()=>null,querySelectorAll:selector=>selector==='[data-theme-pick]'?buttons:selector==='[data-tone-key]'?[...elements.values()].filter(x=>x.attributes['data-tone-key']):[]},window:{addEventListener:(k,fn)=>events[k]=fn},localStorage:{getItem:k=>{if(blocked)throw Error('unavailable');return values.get(k);},setItem:(k,v)=>{if(blocked)throw Error('unavailable');values.set(k,v);}}});vm.runInContext(readFileSync(new URL('../public/theme.js',import.meta.url),'utf8'),context);return {values,events,el,buttons,context,iframe};}
test('theme choice persists locally and synchronizes tabs without replacing the playing iframe',()=>{const r=fixture();r.buttons[1].click();assert.equal(r.el('body').attributes['data-theme'],'chiikawa');assert.equal(r.values.get('jukebox-theme'),'chiikawa');assert.equal(r.iframe.src,'/player');r.events.storage({key:'jukebox-theme',newValue:'hachiware'});assert.equal(r.el('body').attributes['data-theme'],'hachiware');assert.equal(r.buttons[2].attributes['aria-pressed'],'true');assert.equal(r.iframe.src,'/player');});
test('untrusted stored theme names and unavailable browser storage safely fall back',()=>{assert.equal(fixture('__proto__').el('body').attributes['data-theme'],'usagi');const r=fixture('usagi',true);r.buttons[2].click();assert.equal(r.el('body').attributes['data-theme'],'hachiware');assert.match(r.el('theme-status').textContent,/이 탭/);});

test('character switches rerender bound status and feedback while preserving raw errors and playback uncertainty',()=>{const r=fixture(),voice=r.context.window.MusicTheme;voice.bind('status','sent_unconfirmed');voice.feedback('오류: 재생 제한 [YOUTUBE_150]','event',true);for(const button of r.buttons.slice(1)){button.click();assert.match(r.el('status').textContent,/TV/);assert.match(r.el('status').textContent,/확인/);assert.doesNotMatch(r.el('status').textContent,/지금 재생 중/);assert.ok(r.el('feedback').textContent.endsWith('오류: 재생 제한 [YOUTUBE_150]'));assert.doesNotMatch(r.el('feedback').textContent,/푸루|우라우라/);assert.match(voice.text('confirmBody'),/현재 곡|지금 곡/);assert.match(voice.text('confirmBody'),/대기열.*비워/);assert.equal(r.iframe.src,'/player');}voice.bind('status','recovery_required');assert.match(r.el('status').textContent,/운영자/);});

test('new themes restore their own artwork, status and selection on reload', () => {
  for (const [name, label] of [['kurimanju', '쿠리만쥬'], ['shisa', '시사']]) {
    const room = fixture(name);
    assert.equal(room.el('body').attributes['data-theme'], name);
    assert.equal(room.context.window.MusicTheme.current().name, label);
    assert.equal(room.context.window.MusicTheme.current().icon, '/' + name + '-avatar.png');
    assert.equal(room.context.window.MusicTheme.current().art, '/' + name + '-idle.png');
    assert.equal(room.context.window.MusicTheme.current().empty, '/' + name + '-empty.png');
    const cover = room.el('shared-art');
    cover.setAttribute('data-idle', 'true');
    room.events.storage({ key: 'jukebox-theme', newValue: name });
    assert.equal(cover.src, '/' + name + '-idle.png');
    cover.setAttribute('data-idle', 'false');
    cover.src = 'https://i.ytimg.com/vi/example/mqdefault.jpg';
    room.events.storage({ key: 'jukebox-theme', newValue: 'usagi' });
    assert.equal(cover.src, 'https://i.ytimg.com/vi/example/mqdefault.jpg');
    room.events.storage({ key: 'jukebox-theme', newValue: name });
    assert.equal(room.buttons.find(button => button.attributes['data-theme-pick'] === name).attributes['aria-pressed'], 'true');
    assert.equal(room.iframe.src, '/player');
  }
});

test('Rakko uses distinct illustrations and keeps its own voice on reload', () => {
  const room = fixture('rakko');
  const theme = room.context.window.MusicTheme;
  assert.equal(room.el('body').attributes['data-theme'], 'rakko');
  assert.equal(theme.current().name, '랏코');
  assert.deepEqual(
    [theme.current().icon, theme.current().art, theme.current().empty],
    ['/rakko-header.png', '/rakko-idle.png', '/rakko-empty.png'],
  );
  for (const page of ['index.html', 'queue.html']) {
    const html = readFileSync(new URL('../public/' + page, import.meta.url), 'utf8');
    assert.match(html, /class="dance-friend dance-rakko"><img src="\/rakko-face\.png" data-still-src="\/rakko-face\.png" data-animated-src="\/rakko-dance\.gif"/);
  }
  assert.match(theme.text('playlistHeading'), /랏코/);
  assert.match(theme.text('observing'), /재생 상태는 확인 중/);
  const button = room.buttons.find(item => item.attributes['data-theme-pick'] === 'rakko');
  assert.equal(button.attributes['aria-pressed'], 'true');
  const cover = room.el('shared-art');
  cover.setAttribute('data-idle', 'true');
  room.events.storage({ key: 'jukebox-theme', newValue: 'rakko' });
  assert.equal(cover.src, theme.current().art);
  assert.equal(room.iframe.src, '/player');
});

test('each shared room has its original wallpaper and distinct picker, idle, empty and resting art',()=>{
  const html=readFileSync(new URL('../public/queue.html',import.meta.url),'utf8');
  const css=readFileSync(new URL('../public/room.css',import.meta.url),'utf8');
  assert.ok(html.includes('class="brand-scene"'));
  for(const name of ['usagi','chiikawa','hachiware','kurimanju','shisa','rakko']){
    const theme=fixture(name).context.window.MusicTheme.current();
    const picker=html.split('data-theme-pick="'+name+'"')[1].split('src="')[1].split('"')[0];
    const resting=html.split('dance-friend dance-'+name+'"')[1].split('data-still-src="')[1].split('"')[0];
    assert.equal(new Set([picker,theme.art,theme.empty,resting]).size,4,name);
    const selector=name==='usagi'?'body':'body[data-theme='+name+']';
    assert.ok(css.includes(selector+"{--wall:url('/"+name+"-wallpaper.jpg');--scene:"),name);
  }
});

test('the three drivers have individual cars and all six rooms change their guidance',()=>{
  const rooms=['usagi','hachiware','chiikawa','rakko','shisa','kurimanju'];
  const themes=rooms.map(name=>fixture(name).context.window.MusicTheme);
  for(const [i,name] of rooms.slice(0,3).entries()) assert.equal(themes[i].current().art,'/'+name+'-car.png');
  for(const key of ['firstSong','idle','buffering','waitLabel','requestHeading','guideHeading','guideFind','guideQueue','guideChat','orderHint','shareLabel','searchBusy','addBusy']){
    const lines=themes.map(t=>t.text(key));
    assert.ok(lines.every(Boolean),key);
    assert.equal(new Set(lines).size,6,key);
  }
});

test('all six rooms isolate dancers and load three different matching stickers',()=>{
  const room=fixture();
  const names=['usagi','chiikawa','hachiware','kurimanju','shisa','rakko'];
  const figures=names.map(id=>({classList:{contains:key=>key==='dance-'+id}}));
  const stickers=['playlist','guide','welcome'].map(role=>({
    getAttribute:key=>key==='data-room-sticker'?role:null, removeAttribute(){}
  }));
  const doc=room.context.document, query=doc.querySelectorAll;
  doc.querySelectorAll=selector=>selector==='.dance-friend'?figures:selector==='[data-room-sticker]'?stickers:query(selector);
  const pictures=new Set();
  for(const [i,name] of names.entries()){
    room.buttons[i].click();
    assert.deepEqual(figures.map(f=>f.hidden),names.map(n=>n!==name));
    for(const [j,img] of stickers.entries()){
      const file=name==='chiikawa' && j===1 ? '/guide-friend.png' :
        name==='hachiware' && j===0 ? '/playlist-wink.png' :
        '/'+name+'-'+['playlist','guide','welcome'][j]+'.webp';
      assert.equal(img.src,file);
      assert.ok(readFileSync(new URL('../public'+file,import.meta.url)).length>0);
      pictures.add(file);
    }
  }
  assert.equal(pictures.size,18);
});

test('Shisa addresses the listener in the welcome and ordering flow',()=>{
  const theme=fixture('shisa').context.window.MusicTheme;
  assert.match(theme.current().headline,/샤부님/);
  for(const key of ['firstSong','searchFound'])assert.match(theme.text(key),/샤부님/);
});

test('recap motion button preserves its icon and follows reduced motion',()=>{
  const label={},attrs={};
  const toggle={
    querySelector:selector=>selector==='span'?label:null,
    setAttribute:(key,value)=>{attrs[key]=value},
    set textContent(_){assert.fail('replacing the entire button removes its icon')}
  };
  const media={matches:false,addEventListener(_,handler){this.change=handler}};
  const document={
    getElementById:id=>id==='party-toggle'?toggle:{replaceChildren(){}},
    addEventListener(){}
  };
  vm.runInNewContext(readFileSync(new URL('../public/party.js',import.meta.url),'utf8'),{document,matchMedia:()=>media});
  assert.equal(label.textContent,'꽃가루 끄기');
  toggle.onclick();
  assert.equal(label.textContent,'꽃가루 켜기');
  assert.equal(attrs['aria-pressed'],'false');
  toggle.onclick();
  assert.equal(attrs['aria-pressed'],'true');
  media.matches=true;
  media.change();
  assert.equal(toggle.disabled,true);
  assert.equal(attrs['aria-pressed'],'false');
  assert.equal(label.textContent,'동작 최소화');
});
