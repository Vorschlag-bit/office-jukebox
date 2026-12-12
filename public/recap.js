'use strict';
(() => {
  const el = id => document.getElementById(id);
  let invite = /^#pair=([A-F0-9]{32})$/.exec(location.hash)?.[1];
  if (location.hash.startsWith('#pair=')) history.replaceState(null,'',location.pathname+'#recap');
  if (invite) {
    el('invite').hidden=false;
    setTimeout(()=>{if(invite){invite='';el('invite').hidden=true;el('link-note').textContent='개인 링크가 만료됐어요. Chat에서 새 링크를 요청해 주세요.';linkStatus();}},300000);
    el('accept-link').onclick=()=>document.dispatchEvent(new CustomEvent('accept-invite',{detail:invite}));
    el('decline-link').onclick=()=>{ invite=''; el('invite').hidden=true; linkStatus(); };
  }
  let data, serial = 0, slide = 0;
  const fmt = n => n.toLocaleString('ko-KR');
  const label = m => m.slice(0,4)+'년 '+Number(m.slice(5))+'월';
  const node = (tag,text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };

  // Each consecutive group of five gets the full cast, even with tied ranks.
  const cast = [
    ['usagi','우사기','avatar.png','usagi-snack.jpg','usagi-cheer.jpg'],
    ['chiikawa','치이카와','chiikawa-avatar.png','chiikawa-wallpaper.jpg'],
    ['hachiware','하치와레','hachiware-avatar.png','hachiware-wallpaper.jpg'],
    ['kurimanju','쿠리만쥬','kurimanju-avatar.png','kurimanju-idle.png','kurimanju-empty.png'],
    ['shisa','시사','shisa-avatar.png','shisa-idle.png','shisa-empty.png']
  ];
  function portrait(kind, index) {
    const [year,month] = data.month.split('-').map(Number);
    const cycle = year*12+month-1;
    const offset = kind==='people'?2:0;
    const [id,name,...images] = cast[(cycle+index+offset)%cast.length];
    const variant = kind==='people' ? 0 : 1+(cycle+Math.floor(index/5))%(images.length-1);
    return {id,name,src:'/'+images[variant]};
  }
  function character(kind,index) {
    const art=portrait(kind,index);
    const face=document.createElement('img');
    face.alt=''; face.title=art.name; face.loading='lazy';
    face.className='portrait '+art.id+(art.src.endsWith('.jpg')?' scene':'');
    face.src=art.src;
    return face;
  }

  function story() {
    const songs = data.songs, people = data.people;
    const cards = [
      [label(data.month)+' · 우리의 플레이리스트',fmt(data.total)+'번 재생',data.incomplete?'사용자 신청 기준 · 곡별 기록 일부 제외':fmt(songs.length)+'곡을 함께 들었어요'],
      ['가장 사랑받은 곡',songs[0]?.title || '아직 첫 곡을 기다려요',leader(songs)],
      ['이달의 선곡왕',people[0]?.name || '아직 선곡왕이 없어요',leader(people)]
    ];
    function leader(rows) {
      if (!rows.length) return '신청한 곡이 재생되면 여기에 기록돼요';
      const ties = rows.filter(x=>x.rank===1).length;
      return fmt(rows[0].count)+'회 재생'+(ties>1?' · 공동 1위 '+ties+(rows===songs?'곡':'명'):'');
    }
    const [a,b,c] = cards[slide];
    el('story').dataset.slide = slide;
    const hero = el('star-art');
    hero.src = slide===0 ? '/chiikawa-avatar.png' : slide===1 ? '/avatar.png' : '/hachiware-avatar.png';
    if(data.total) document.dispatchEvent?.(new Event('celebrate'));
    el('summary-label').textContent = a;
    el('total').textContent = b;
    el('stats').textContent = c;
    el('pages').textContent = (slide+1)+' / 3';
  }

  function list(kind,limit=10) {
    const rows=data[kind], target=el(kind), more=el('more-'+kind);
    target.replaceChildren();
    if (!rows.length) target.append(node('li',kind==='songs'?'이달에 재생된 신청곡이 없어요.':'이달에 참여한 선곡자가 없어요.'));
    for (const [index,row] of rows.slice(0,limit).entries()) {
      const item=node('li','');
      const rank=node('b',row.rank);
      if(row.rank<=3) rank.className='winner';
      item.append(rank,character(kind,index));
      if(kind==='songs') {
        const image=document.createElement('img');
        image.className='album'; image.alt=''; image.loading='lazy';
        image.src='https://i.ytimg.com/vi/'+encodeURIComponent(row.videoId)+'/mqdefault.jpg';
        const link=node('a',row.title);
        link.href='https://www.youtube.com/watch?v='+encodeURIComponent(row.videoId);
        link.target='_blank'; link.rel='noopener noreferrer';
        item.append(image,link);
      } else {
        const me = row.name===data.mine;
        item.append(node('span',row.name+(me?' · 나':'')));
        if(me) item.className='mine';
      }
      item.append(node('strong',fmt(row.count)+'회'));
      target.append(item);
    }
    more.hidden=rows.length<=limit;
    more.onclick=()=>list(kind,limit+20);
  }

  async function load(month) {
    const id=++serial;
    el('recap-error').textContent='기록을 불러오고 있어요…';
    el('report').hidden=true;
    try {
      const r=await fetch('/api/public/recap'+(month?'?month='+encodeURIComponent(month):''),{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok) throw Error();
      const result=await r.json();
      if(id!==serial) return;
      data=result; linkStatus();
      el('partial').hidden=!data.incomplete;
      el('month').replaceChildren(...data.months.map(m=>new Option(label(m),m,false,m===data.month)));
      slide=0;
      story(); list('songs'); list('people');
      const me=data.people.find(p=>p.name===data.mine);
      el('mine').textContent=me?'내 닉네임 · '+me.name+'  /  '+me.rank+'위 · '+fmt(me.count)+'회':'익명 선곡자 '+fmt(data.people.length)+'명';
      el('recap-error').textContent='';
      el('report').hidden=false;
    } catch {
      if(id===serial) el('recap-error').textContent='기록을 가져오지 못했어요. 음악방 연결을 확인한 뒤 새로고침해 주세요.';
    }
  }
  let ready=false;
  function linkStatus(){
    el('unlink').hidden=!ready || !data?.linked;
    if(data?.linked && invite) { invite=''; el('invite').hidden=true; }
    el('pair').hidden=!!invite || !ready || !!data?.linked || data?.month!==data?.months[0];
    el('link-state').textContent=data?.linked?'✓ Chat 연결됨':'';
  }
  document.addEventListener('web-ready',()=>{ready=true;linkStatus();});
  document.addEventListener('recap-linked',()=>{if(invite)invite='';el('invite').hidden=true;load();});
  function route(){
    const page=['#recap','#settings'].includes(location.hash)?location.hash:'#room';
    el('monthly').hidden=page!=='#recap';
    el('live-view').hidden=page==='#recap';
    document.querySelectorAll('nav a').forEach(a=>{
      if(a.hash===page) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    if(page==='#recap') load();
    else serial++;
    if(page==='#settings') el('settings').scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  }
  el('prev').onclick=()=>{slide=(slide+2)%3;story();};
  el('next').onclick=()=>{slide=(slide+1)%3;story();};
  el('month').onchange=()=>load(el('month').value);
  el('update').onclick=()=>load(el('month').value===data?.months[0]?null:el('month').value);
  window.addEventListener('hashchange',route);
  route();
})();
