'use strict';
(function () {
  var key = 'jukebox-theme', active = 'usagi';
  var themes = {
    usagi: { name:'우사기', english:'USAGI SNACK ROOM', headline:'우라우라! 폴짝 한 곡!', description:'푸루야! 좋아하는 노래 들고 우사기랑 같이 듣자 ♡', label:'노란 간식방', icon:'/usagi-pick.webp', art:'/usagi-car.png', empty:'/usagi-story.png', welcome:'우라우라! 신청한 순서대로 폴짝폴짝 ♡', waiting:'쥬르리… 다음 신청곡을 기다려!', sticker:'야하~야핫! ♡', source:'https://chiikawawallpaper.com/ja/desktop-wallpaper/usagi' },
    chiikawa: { name:'치이카와', english:'CHIIKAWA SWEET ROOM', headline:'와…아…! ♪', description:'응… 응! ♡ (좋아하는 노래, 함께 듣는 음악방)', label:'분홍 디저트방', icon:'/chiikawa-body.png', art:'/chiikawa-car.png', empty:'/chiikawa-story.png', welcome:'응…! ♪ (한 곡씩, 신청한 순서대로)', waiting:'…♪ (다음 신청곡을 기다리는 중)', sticker:'에헤헤…♡', source:'https://chiikawawallpaper.com/ja/desktop-wallpaper/chiikawa' },
    hachiware: { name:'하치와레', english:'HACHIWARE SKY ROOM', headline:'같이 듣자는 고야? ♪', description:'네가 발견한 고 노래, 같이 듣자 ♡', label:'파란 하늘방', icon:'/hachiware-body.png', art:'/hachiware-car.png', empty:'/hachiware-story.png', welcome:'기대된다, 다음 곡도! 이 순서대로 이어지는 고네 ♪', waiting:'아직 없네, 신청곡! 같이 찾아볼까, 듣고 싶은 노래? ♪', sticker:'고거잖아, 고거!! ♪', source:'https://chiikawawallpaper.com/ja/desktop-wallpaper/hachiware' },
    kurimanju: { name:'쿠리만쥬', english:'KURIMANJU NIGHT WALK', headline:'캬~하..! 밤과자 한 입.', description:'꿀꺽… 한 곡 더 듣고 가.', label:'밤 산책', icon:'/kurimanju-avatar.png', art:'/kurimanju-idle.png', empty:'/kurimanju-empty.png', welcome:'차례대로 한 곡씩. 캬~하… 좋다.', waiting:'크으… 밤과자랑 다음 곡 기다리는 중.', sticker:'크으~하! 좋다 ♪', source:'https://www.anime-chiikawa.jp/' },
    shisa: { name:'시사', english:'SHISA OKINAWA EVENING', headline:'샤부님! 어서 오세요~!', description:'오늘은 제가 노래 주문을 받을게요! 많이 연습했어요 ♪', label:'오키나와 저녁', icon:'/shisa-avatar.png', art:'/shisa-idle.png', empty:'/shisa-empty.png', welcome:'신청해 주신 순서대로 틀어 드릴게요!', waiting:'첫 신청곡 기다리고 있어요~!', sticker:'우레시사~! ♪', source:'https://www.anime-chiikawa.jp/chara.html' },
    rakko: {
      name: '랏코', english: 'RAKKO MUSIC ROOM', label: '초록 휴식방',
      headline: '왔군. 한 곡 듣고 가지.',
      description: '좋아하는 곡을 골라라. 딸기 케이크는 내가 준비하지.',
      icon: '/rakko-header.png', art: '/rakko-idle.png',
      empty: '/rakko-empty.png', source: '/rakko-wallpaper.jpg',
      welcome: '좋다. 들어온 순서대로 한 곡씩.',
      waiting: '아직 첫 신청곡을 기다리고 있다. 잠시 쉬어도 좋다.',
      sticker: '음. 과자는 한 입만….'
    }
  };
  var commonCopy = {"connected": "푸루! 음악방 연결됨", "disconnected": "후웅? 서버에 다시 연결하는 중", "queueConnected": "푸루! 연결됨 · 5초마다 새로고침", "queueDisconnected": "후웅? 연결이 끊겼어. 표시된 목록은 마지막으로 받은 정보야.", "playing": "♪ 지금 재생 중!", "paused": "후운~ 잠깐 쉬는 중 · 일시정지", "sent_unconfirmed": "푸루… TV 재생 확인 중", "dispatching": "푸루… 다음 곡 준비 중", "recovery_required": "재생 상태를 확인하고 있어. 운영자를 불러 줘!", "error": "후와~앙… 재생 확인이 필요해", "blocked": "재생 허용을 기다리는 중", "unknown": "재생 상태 확인 중", "firstSong": "쥬르리… 첫 신청곡 기다리는 중!", "idle": "아직 재생 중인 곡이 없어.", "queuePaused": "대기열이 일시정지됐어. 계속 재생을 눌러 줘.", "nextBody": "우라우라! 이 곡이 끝나면 다음 신청곡이 순서대로 출발해!", "bgm": "푸루루~ 신청곡을 기다리며 계절 BGM을 틀고 있어! 신청하면 네 노래가 먼저야 ♡", "pausedBody": "후운~ 잠깐 쉬는 거구나. 계속 재생을 누르면 다시 출발!", "blockedBody": "하아? 재생 허락이 필요하대! 아래 영상의 재생 버튼을 눌러 줘.", "recoveryBody": "연결이 끊겼던 곡이에요. 원하는 때 다시 시작하세요.", "errorBody": "후와~앙… 영상이 막혔어. 다시 재생하거나 다음 곡을 골라 줘.", "invite": "이~! 좋아하는 YouTube 링크를 데려와 줘. 우사기가 기다릴게!", "queueNote": "푸루! 신청한 순서대로, 새치기 없이 폴짝폴짝!", "requestLabel": "이~! 오늘은 어떤 곡을 들을까?", "emptyInvite": "푸루야! 네가 좋아하는 노래도 데려와 줘.", "footer": "푸루루루~♪ 음악이랑 간식이랑, 오늘도 우사기랑!", "confirmTitle": "후웅? 오늘 음악은 여기까지?", "confirmBody": "정지하면 현재 곡도 멈추고 대기열도 전부 비워져. 정말 정리할까?", "searchHint": "신청하기는 첫 검색 결과를 추가해요. 검색으로 후보를 골라도 좋아요.", "urlHint": "영상·재생목록에서 공유 → 링크 복사 후 붙여 넣으세요. 곡명 검색은 아직 연결하지 않았어요.", "playerOnline": "재생 화면 연결됨", "playerOffline": "이 화면에서 재생을 눌러 영상을 연결하세요.", "copyDone": "주소를 복사했어요. 같은 Wi-Fi의 다른 컴퓨터에서 열어 주세요.", "copySelected": "주소를 선택했어요. Ctrl+C 또는 ⌘C로 복사해 주세요.", "publicIntro": "관리자 키 없이 신청할 수 있어요. 곡명은 검색한 뒤 고르고, 영상·재생목록 링크는 바로 담아 주세요.", "publicOrder": "푸루! 새 노래는 먼저 들어온 신청곡 뒤에 폴짝! 자동 배경음악이 나오는 중이면 신청곡부터 틀어 줄게. 쉿, 누가 신청했는지는 다른 참여자에게 안 보여. 운영자는 신청자를 구분하는 내부 정보를 처리할 수 있어.", "choiceHint": "검색 결과는 5분 동안 유효해요. 원하는 곡의 ＋ 신청을 눌러 주세요.", "searchFound": "검색했어요! 아래에서 원하는 곡의 ＋ 신청을 눌러 주세요."};
  var characterCopy = {"chiikawa": {"connected": "응…! (음악방 연결됨)", "disconnected": "어…? (음악방에 다시 연결하는 중)", "queueConnected": "응…! ♪ (연결됨 · 5초마다 새로고침)", "queueDisconnected": "으… (연결이 끊겼어. 목록은 마지막으로 받은 정보야.)", "playing": "와…아…! ♪ (지금 재생 중)", "paused": "후우… (일시정지)", "sent_unconfirmed": "응…? (TV에서 재생되는지 확인 중…)", "dispatching": "응…! (다음 곡을 준비하는 중…)", "recovery_required": "아… 어… (재생 상태 확인이 필요해. 운영자를 불러 줘.)", "error": "으으… (재생을 확인해 줘.)", "blocked": "아…! (재생 허용 버튼을 눌러 줘.)", "unknown": "응…? (재생 상태를 확인하는 중…)", "firstSong": "…♪ (첫 신청곡을 기다리는 중)", "idle": "… (재생 중인 곡이 없어.)", "queuePaused": "후… (대기열이 일시정지됐어. 계속 재생을 눌러 줘.)", "nextBody": "응…! ♪ (지금 곡 다음에 신청곡이 차례대로 이어져.)", "bgm": "후…♪ (신청곡을 기다리며 계절 BGM을 틀고 있어. 새 신청곡이 우선이야.)", "pausedBody": "후… 잠깐… 쉬자. (계속 재생을 누르면 다시 시작해.)", "blockedBody": "아…! (아래 영상의 재생 버튼을 눌러 소리 있는 재생을 허용해 줘.)", "recoveryBody": "으… 응… (연결이 끊겼던 곡이야. 자동으로 다시 틀지 않았어. 상태를 확인해 줘.)", "errorBody": "으으… (재생이 막혔어. 오류를 확인하고 다시 재생하거나 다음 곡을 골라 줘.)", "invite": "와…! ♪ (좋아하는 노래의 YouTube 링크를 넣어 줘.)", "queueNote": "응… 응! ♪ (신청한 순서대로)", "requestLabel": "…♪ 응? (어떤 노래를 들을까?)", "emptyInvite": "…와아…♡ (좋아하는 노래를 신청해 줘.)", "footer": "에헤…헤… ♡", "confirmTitle": "어…? (음악을 정지할까?)", "confirmBody": "으… 응…? (정지하면 현재 곡이 멈추고 대기열이 전부 비워져. 정말 정지할까?)", "searchHint": "응…! (검색으로 후보를 고를 수 있어. 신청하기는 첫 결과를 추가해.)", "urlHint": "응… 링크를… 여기…! (YouTube 공유 링크로 신청해 줘. 곡명 검색은 아직 연결 전이야.)", "playerOnline": "응…! (재생 화면 연결됨)", "playerOffline": "아…! (이 화면에서 재생을 눌러 영상을 연결해 줘.)", "copyDone": "응…! ♡ (복사했어. 같은 Wi-Fi의 다른 컴퓨터에서 열어 줘.)", "copySelected": "응…! (주소를 선택했어. Ctrl+C 또는 ⌘C로 복사해 줘.)", "publicIntro": "응…! ♪ (곡명을 검색해 고르거나 YouTube 영상·재생목록 링크를 넣어 줘. 관리자 키는 필요 없어.)", "publicOrder": "응… 응! (신청곡 뒤에 차례대로 담겨. 자동 BGM보다 신청곡이 우선이야. 다른 참여자에게 신청자는 표시되지 않아.)", "choiceHint": "…와아! (원하는 곡의 ＋ 신청을 눌러 줘. 검색 결과는 5분 동안 유효해.)", "searchFound": "와…아…! ♪ (아래에서 원하는 곡의 ＋ 신청을 눌러 줘.)"}, "hachiware": {"connected": "연결됐어! 같이 들을 수 있겠네, 이제 ♪", "disconnected": "어라…? 끊긴 고야, 연결? 다시 확인해 볼게!", "queueConnected": "연결됐어! 새로 가져올게, 5초마다 ♪", "queueDisconnected": "끊겼나 봐, 연결이…! 지금 목록은 마지막으로 받은 고야.", "playing": "들린다…! 고 노래 ♪ · 지금 재생 중", "paused": "쉬는 고구나, 잠깐! · 일시정지", "sent_unconfirmed": "확인하는 중이야! TV에서 진짜 나오는지…", "dispatching": "준비하고 있어, 다음 곡! 조금만 기다려 줘 ♪", "recovery_required": "어라…? 확인이 필요해, 재생 상태! 운영자한테 부탁하자.", "error": "확인해 보자, 재생 오류부터…!", "blocked": "필요한 고야…? 재생 허용! 버튼을 눌러 줘.", "unknown": "확인해 볼게, 지금 재생 상태!", "firstSong": "뭘 만나게 될까…? 첫 신청곡! ♪", "idle": "아직 없네, 재생 중인 노래! 같이 골라볼까?", "queuePaused": "쉬고 있네, 대기열도! 계속 재생을 누르면 돼.", "nextBody": "이어지는 고구나! 이 곡 다음에, 네가 신청한 노래가 ♪", "bgm": "고냥 듣고 있을까, 계절 BGM? 신청하면 고 노래가 먼저야 ♪", "pausedBody": "쉬었다 듣자, 잠깐! 준비되면 계속 재생을 눌러 줘.", "blockedBody": "아하, 고거였구나! 재생 허용이 필요해. 아래 영상의 재생 버튼을 눌러 줘!", "recoveryBody": "끊겼던 고네, 연결이! 자동으로 다시 틀지는 않았어. 상태부터 확인하자.", "errorBody": "어라… 막힌 고야? 재생이! 오류를 확인하고 다시 재생하거나 다음 곡을 골라 줘.", "invite": "같이 듣자! 네가 발견한 고 노래 ♪ YouTube 링크를 넣어 줘.", "queueNote": "기대된다, 다음 곡도! 이 순서대로 이어지는 고네 ♪", "requestLabel": "발견했어? 좋아하는 노래 ♪", "emptyInvite": "같이 찾아볼까? 듣고 싶은 고 노래!", "footer": "좋았다… 오늘 같이 들은 노래! 또 듣자, 다음에도 ♪", "confirmTitle": "여기까지인 고야…? 오늘 음악은!", "confirmBody": "정지하면 지금 곡이 멈추고 대기열도 전부 비워져! 정말 정지할까?", "searchHint": "골라보자, 검색 결과에서! 신청하기를 누르면 첫 결과가 바로 추가돼.", "urlHint": "붙여 줘, YouTube 공유 링크! 곡명 검색은 아직 연결 전이야.", "playerOnline": "연결됐어, 재생 화면도! 같이 들을 준비가 된 고네 ♪", "playerOffline": "눌러 줘, 이 화면의 재생 버튼! 영상을 연결할 수 있어.", "copyDone": "복사했어, 음악방 주소! 같은 Wi-Fi의 다른 컴퓨터에서 열어 줘 ♪", "copySelected": "선택했어, 주소! Ctrl+C 또는 ⌘C로 복사하면 돼.", "publicIntro": "고거잖아, 고거!! 듣고 싶은 노래! 곡명으로 검색해서 고르거나 YouTube 영상·재생목록 링크를 넣어 줘. 관리자 키는 필요 없어 ♪", "publicOrder": "담길 고야, 지금 신청곡 뒤에! 자동 BGM보다 신청곡이 먼저야. 다른 참여자에게 신청자는 보이지 않아.", "choiceHint": "찾던 고 노래, 여기 있어? ＋ 신청을 눌러 줘! 검색 결과는 5분 동안 유효해.", "searchFound": "찾았어, 노래들! 고거잖아, 고거!! 아래에서 원하는 곡의 ＋ 신청을 눌러 줘 ♪"}};
  var reactions = {"chiikawa": {"added": ["와…아…! ♪", "…와! ♡", "에헤…헤… ♡"], "error": ["으… 으으…", "어…?", "으으…!"], "result": ["응…!", "와…!", "…응, 응!"], "paused": ["후우…", "…후…", "응…"], "next": ["응… 응! ♪", "와아…♪", "…♪"], "cancel": ["아… 응…", "…응.", "후…"]}, "hachiware": {"added": ["담았어, 네가 고른 고 노래! 차례대로 기다리면 돼 ♪", "듣고 싶었던 고거잖아, 고거!! 신청 결과를 아래에 적었어.", "같이 듣자는 고네, 이 노래도! 추가 결과를 확인해 줘 ♪"], "error": ["어라…? 확인해 보자, 아래 오류부터!", "막힌 고야…? 이유를 먼저 읽어보자, 아래에서.", "고냥 다시 누르기 전에… 확인해 줘, 아래 오류 안내!"], "result": ["도착했어, 확인한 내용! 같이 보자 ♪", "아하! 고런 고구나. 아래 결과를 봐 줘!", "같이 볼까, 어떤 결과인지? 아래에 있어!"], "paused": ["쉬어가는 고구나, 잠깐! 요청 결과는 아래에 있어.", "받았어, 일시정지 요청! 지금 상태도 확인하자.", "쉬었다 듣자는 고네! 요청 결과부터 봐 줘 ♪"], "next": ["만나러 가는 고구나, 다음 노래! 요청 결과를 확인해 줘.", "받았어, 다음 곡 요청! 결과를 같이 볼까?", "다음으로 가자는 고야?! 결과는 아래에 있어."], "cancel": ["다음에 듣자는 고구나, 이 곡은! 취소 결과야.", "확인해 줘, 취소한 곡! 아래에 있어.", "취소 요청이네, 고 노래! 아래 결과를 봐 줘."]}};
  Object.assign(commonCopy, {
    themeHeading: '이~! 오늘은 어떤 음악방?',
    danceHeading: '야하~야핫! 같이 폴짝 ♫',
    playlistHeading: '우~라~! 우사기 전체 플리',
    playing: '우라라라~! ♪ 지금 재생 중',
    dispatching: '우나! 다음 곡 준비 중 ♪',
    requestLabel: '푸루야! 듣고 싶은 노래 있어?',
    publicIntro: '이~! 곡명으로 찾아 고르거나 YouTube 영상·재생목록 링크를 붙여 줘. 관리자 키 없이 신청할 수 있어!',
    searchFound: '야핫! 찾았어 ♪ 듣고 싶은 곡의 ＋ 신청을 눌러 줘.',
    choiceHint: '이~! 마음에 드는 곡을 콕 골라 줘. 검색 결과는 5분 동안 유효해.',
    footer: '쥬르리… 간식 한 입, 노래 한 곡 ♡'
  });
  var themeHeadings = {
    chiikawa: '응…! ♡ (오늘의 음악방 꾸미기)',
    hachiware: '고 테마로 꾸밀까? ♪'
  };
  ['chiikawa', 'hachiware'].forEach(function (name) {
    Object.assign(characterCopy[name], {
      themeHeading: themeHeadings[name],
      danceHeading: '같이 들으면 더 신나 ♫',
      playlistHeading: '우리의 전체 플리'
    });
  });
  commonCopy.observing='TV 영상 확인됨 · 재생 상태 정보가 달라 확인 중';
  characterCopy.hachiware.observing='확인했어, TV에서 고른 영상! 재생 상태는 확인 중이야.';
  characterCopy.chiikawa.observing='응…! (TV 영상 확인됨 · 재생 상태 확인 중)';
  commonCopy.externalBody='TV에서 직접 고른 노래를 따라가는 중이야! 신청곡이 들어오면 재생이 확인된 수동 선곡보다 먼저 틀어 줘. 신청곡이 모두 끝나면 이 노래로 돌아와. 돌아갈 노래가 없으면 계절 BGM을 틀어 줘. 일시정지 중에는 계속 재생을 눌러 줘.';
  characterCopy.hachiware.externalBody='따라가고 있어, TV에서 고른 고 노래! 신청곡이 들어오면 재생이 확인된 수동 선곡보다 먼저 틀어 줘. 신청곡이 모두 끝나면 이 노래로 돌아와. 돌아갈 노래가 없으면 계절 BGM을 틀어 줘. 일시정지 중에는 계속 재생을 눌러 줘.';
  characterCopy.chiikawa.externalBody='응…! ♪ (TV 수동 선곡을 따라가는 중이야. 신청곡이 들어오면 재생이 확인된 수동 선곡보다 먼저 틀어 줘. 신청곡이 모두 끝나면 이 노래로 돌아와. 돌아갈 노래가 없으면 계절 BGM을 틀어 줘. 일시정지 중에는 계속 재생을 눌러 줘.)';
  characterCopy.kurimanju = {
    connected: '하아~… 음악방 연결됐어.', disconnected: '어라. 다시 연결하는 중.',
    queueConnected: '연결됐어. 플리는 5초마다 갱신돼.', queueDisconnected: '연결이 끊겼어. 마지막으로 받은 플리야.',
    firstSong: '첫 곡은 뭘로 할까?', idle: '아직 재생 중인 곡이 없어.', paused: '잠깐 쉬는 중.',
    playing: '하아~… 이 곡, 좋다. ♪', sent_unconfirmed: 'TV에서 재생되는지 확인 중이야.',
    recovery_required: 'TV 재생을 확인해야 해. 운영자를 불러 줘.',
    requestLabel: '한 곡 골라 볼까?', themeHeading: '오늘은 어느 방에서 들을까?',
    danceHeading: '한 곡 듣고, 몸도 살짝 ♪', playlistHeading: '밤과자 곁들인 전체 플리',
    footer: '하아~… 오늘 선곡 좋았다.'
  };
  characterCopy.shisa = {
    connected: '연결됐어요~!', disconnected: '음악방에 다시 연결하고 있어요!',
    queueConnected: '연결됐어요! 플리는 5초마다 갱신돼요.', queueDisconnected: '연결이 끊겼어요. 마지막으로 받은 플리예요.',
    firstSong: '첫 신청곡을 기다려요~!', idle: '아직 틀고 있는 곡이 없어요.', paused: '잠깐 쉬고 있어요!',
    playing: '우레시사~! 지금 이 곡이 나오고 있어요 ♪', sent_unconfirmed: 'TV에서 재생되는지 확인하고 있어요!',
    recovery_required: 'TV 재생 상태를 확인해야 해요. 운영자를 불러 주세요!',
    requestLabel: '듣고 싶은 곡을 알려 주세요~!', themeHeading: '오늘은 어떤 음악방으로 꾸며 볼까요?',
    danceHeading: '같이 춤춰요~! ♫', playlistHeading: '시사가 모아 둔 전체 플리',
    footer: '함께 들어 주셔서 감사해요~!'
  };
  reactions.kurimanju = { added:['좋아, 담았어.'], error:['어라… 잠깐.'], result:['여기 있어.'], paused:['쉬었다 듣자.'], next:['다음 곡 들어 볼까.'], cancel:['알았어.'] };
  reactions.shisa = { added:['우레시사~! 신청받았어요.', '네, 샤부님! 한 곡 접수했어요~!'], error:['앗, 잠시만요!'], result:['여기 확인해 주세요~!'], paused:['잠깐 쉬어 갈게요!'], next:['다음 곡이에요~!'], cancel:['알겠어요!'] };
  characterCopy.rakko = {
    connected: '연결됐다. 준비는 끝났다.',
    disconnected: '연결을 다시 확인 중이다. 잠시 기다려 다오.',
    queueConnected: '연결됐다. 플리는 5초마다 갱신된다.',
    queueDisconnected: '연결이 끊겼다. 지금 보이는 건 마지막으로 받은 플리다.',
    playing: '좋군. 지금 재생 중이다. ♪',
    paused: '잠깐 쉬어 가지. · 일시정지',
    sent_unconfirmed: 'TV에서 재생되는지 확인 중이다. 조금 기다려라.',
    dispatching: '다음 곡을 준비 중이다.',
    observing: 'TV 영상은 확인했다. 재생 상태는 확인 중이다.',
    recovery_required: '재생 상태부터 확인해야 한다. 운영자를 불러 다오.',
    error: '재생에 문제가 생겼다. 오류를 먼저 확인해라.',
    blocked: '재생 허용이 필요하다. 버튼을 눌러 다오.',
    unknown: '아직 재생 상태를 확인하고 있다.',
    firstSong: '첫 곡은 네가 정해도 좋다.',
    idle: '지금 재생 중인 곡은 없다.',
    queuePaused: '대기열도 쉬는 중이다. 준비되면 계속 재생을 눌러라.',
    nextBody: '이 곡이 끝나면 신청한 순서대로 이어 간다.',
    bgm: '계절 음악을 틀어 뒀다. 신청곡이 들어오면 그 곡부터 튼다.',
    pausedBody: '서두르지 마라. 계속 재생을 누르면 이어진다.',
    blockedBody: '아래 영상의 재생 버튼을 눌러 다오. 소리 있는 재생에 허용이 필요하다.',
    recoveryBody: '연결이 끊겼던 곡이다. TV의 상태를 확인한 뒤 다시 재생하거나 다음 곡을 골라라.',
    errorBody: '재생을 확인해라. 오류를 살핀 뒤 다시 재생하거나 다음 곡을 골라도 좋다.',
    externalBody: 'TV에서 고른 곡을 따라가는 중이다. 재생이 확인된 수동 선곡보다 신청곡이 우선이다. 신청곡이 끝나면 이 곡으로, 돌아갈 곡이 없으면 계절 BGM으로 간다. 일시정지 중이면 계속 재생을 눌러라.',
    invite: '좋아하는 YouTube 곡이 있나? 링크를 넣어 다오.',
    queueNote: '먼저 신청한 곡부터 차례대로 듣는다.',
    requestLabel: '듣고 싶은 곡을 골라라.',
    emptyInvite: '어떤 곡이든 좋다. 한 곡 신청해 봐라.',
    confirmTitle: '오늘은 여기서 마칠 건가?',
    confirmBody: '정지하면 현재 곡이 멈추고 대기열도 모두 비워진다. 정말 정지할 건가?',
    searchHint: '검색해서 고를 수 있다. 신청하기는 첫 결과를 담는다.',
    urlHint: 'YouTube에서 공유 링크를 복사해 붙여 넣어라. 곡명 검색은 아직 연결되지 않았다.',
    playerOnline: '재생 화면이 연결됐다.',
    playerOffline: '이 화면에서 재생을 눌러 연결해라.',
    copyDone: '주소를 복사했다. 같은 Wi-Fi의 다른 기기에서 열어라.',
    copySelected: '주소를 선택했다. Ctrl+C 또는 ⌘C로 복사해라.',
    publicIntro: '관리자 키 없이 신청할 수 있다. 곡명으로 검색하거나 YouTube 영상·재생목록 링크를 붙여 넣어라.',
    publicOrder: '신청한 순서대로 담고 자동 BGM보다 먼저 튼다. 다른 참여자에게 신청자는 보이지 않는다.',
    choiceHint: '원하는 곡의 ＋ 신청을 눌러라. 결과는 5분간 유효하다.',
    searchFound: '찾았다. 아래에서 듣고 싶은 곡을 골라라.',
    themeHeading: '어느 음악방에서 쉴 건가?',
    danceHeading: '흠. 가볍게 한 걸음만. ♫',
    playlistHeading: '랏코와 듣는 전체 플리',
    footer: '좋은 선곡이었다. 다음에 또 와라.'
  };
  reactions.rakko = {
    added: ['좋다. 신청곡을 담았다.', '그 곡으로 하지. 순서가 오면 틀겠다.'],
    error: ['서두르지 마라. 무슨 일인지 먼저 확인하지.', '잠깐. 아래 안내를 봐라.'],
    result: ['확인했다. 아래를 보면 된다.', '결과가 왔군. 함께 확인하자.'],
    paused: ['쉬어 가도 좋다.', '잠시 숨을 돌리지.'],
    next: ['다음 곡 요청을 확인했다.', '다음으로 갈 건가. 결과를 봐라.'],
    cancel: ['알았다. 취소 결과를 확인해라.', '그 곡은 다음에 들어도 좋다.']
  };
  // Keep status and guidance in the same voice when a theme changes mid-song.
  Object.assign(commonCopy, {
    buffering:'푸루… 노래를 불러오는 중!', waitLabel:'푸루푸루 ♫', firstSong:'야하! 첫 곡은 뭐야?', idle:'듣고 싶은 노래를 콕 찍어 줘!',
    requestHeading:'우라! 노래 신청', guideHeading:'처음 왔어? 이~렇게!',
    guideFind:'곡명을 찾거나 YouTube 영상·재생목록 링크를 쏙 넣어 줘.',
    guideQueue:'한 곡씩 차례대로! 네 노래도 순서가 오면 나와 ♪',
    guideChat:'Chat에서 우사기한테 ‘웹’ 하면 나만의 링크가 뿅!',
    orderHint:'쉿! 이름은 비밀이야. 재생이 확인되면 익명 순위에 쏙!',
    shareLabel:'친구한테 음악방 주소를 쏙!', searchBusy:'우라라! 찾는 중…', addBusy:'플리에 쏙 넣는 중…'
  });
  Object.assign(characterCopy.chiikawa, {
    buffering:'으응… (노래를 불러오는 중)', waitLabel:'두근두근… ♡', firstSong:'와아…! 첫 곡은…?', idle:'응! (한 곡 골라 줘 ♪)',
    requestHeading:'와…! 노래 신청', guideHeading:'응…! (처음이라면)',
    guideFind:'…♪ (곡명을 찾거나 YouTube 영상·재생목록 링크를 넣어 줘.)',
    guideQueue:'응, 응! (한 곡씩 신청한 순서대로 나와.)',
    guideChat:'와아! (Chat에서 우사기에게 ‘웹’을 보내면 개인 링크가 와.)',
    orderHint:'쉿… (재생이 확인되면 익명 순위에 반영돼.)',
    shareLabel:'에헤헤… (음악방 주소)', searchBusy:'으음… (찾는 중)', addBusy:'…! (담는 중)'
  });
  Object.assign(characterCopy.hachiware, {
    buffering:'고 노래 불러오고 있어!', waitLabel:'같이 듣자 ♪', firstSong:'첫 곡, 골라 볼까?', idle:'네가 좋아하는 고 노래 말이야!',
    requestHeading:'신청할 고야? ♪', guideHeading:'고거, 이렇게 하는 거야!',
    guideFind:'곡명을 찾거나 YouTube 영상·재생목록 링크를 넣는 거야.',
    guideQueue:'신청한 순서대로 한 곡씩! 곧 네 차례가 올 거야.',
    guideChat:'Chat에서 우사기에게 ‘웹’을 보내 봐. 너만의 링크가 와!',
    orderHint:'이름은 비밀! 재생이 확인되면 익명 순위에 오르는 고야.',
    shareLabel:'같이 들을래? 음악방 주소야!', searchBusy:'고 노래 찾고 있어!', addBusy:'플리에 담는 중이야!',
    danceHeading:'같이 출 고야? ♫', playlistHeading:'다음에 들을 고 노래들'
  });
  Object.assign(characterCopy.kurimanju, {
    buffering:'꿀꺽… 노래 불러오는 중.', waitLabel:'꿀꺽… ♫', firstSong:'캬~하..! 첫 곡은?', idle:'밤 한 알에 한 곡, 어때?',
    requestHeading:'캬아~! 곡 신청', guideHeading:'후우… 첫 잔은 이렇게.',
    guideFind:'한 모금… 곡명이나 YouTube 영상·재생목록 링크를 넣어.',
    guideQueue:'천천히, 한 곡씩. 신청한 순서대로 나와.',
    guideChat:'Chat에서 우사기에게 ‘웹’을 보내면 개인 링크가 와. 캬~!',
    orderHint:'재생이 확인되면 익명 순위에 한 번. 크으… 좋다.',
    shareLabel:'같이 한 곡… 음악방 주소', searchBusy:'음… 찾는 중.', addBusy:'한 곡 담는 중…',
    playing:'크으~하! 이 곡이다. ♪', paused:'후우… 잠깐 쉬자.', dispatching:'한 모금… 다음 곡 준비 중.',
    queuePaused:'잠시 쉬는 중. 계속 재생을 눌러 줘.', observing:'흠… TV 영상 확인. 재생은 확인 중.',
    themeHeading:'캬하~ 오늘은 어느 방?', danceHeading:'캬~하! 한 걸음 더 ♪', playlistHeading:'크하… 다음 한 곡은?',
    copyDone:'캬! 주소 복사 끝.', footer:'캬아… 오늘 선곡 좋았다.'
  });
  Object.assign(characterCopy.shisa, {
    buffering:'노래를 불러오고 있어요~!', waitLabel:'주문 받아요 ♫', firstSong:'샤부님, 첫 곡은요?', idle:'두근두근… 주문 기다릴게요~!',
    requestHeading:'주문 받겠습니닷!', guideHeading:'샤부님께 배운 신청법!',
    guideFind:'곡명이나 YouTube 영상·재생목록 링크를 넣어 주세요.',
    guideQueue:'주문하신 순서대로 한 곡씩 준비해 드려요!',
    guideChat:'Chat에서 우사기에게 ‘웹’을 보내시면 개인 링크가 와요!',
    orderHint:'재생을 확인하면 익명 순위에 올려 드려요. 우레시사~!',
    shareLabel:'음악방 주소도 챙겨 가세요!', searchBusy:'노래를 찾고 있어요!', addBusy:'주문을 담고 있어요!',
    dispatching:'다음 곡을 준비하고 있어요!', observing:'TV 영상은 확인했어요. 재생 확인 중이에요.',
    queuePaused:'잠시 쉬고 있어요. 계속 재생을 눌러 주세요!'
  });
  Object.assign(characterCopy.rakko, {
    buffering:'불러오는 중이다. 조금만 기다려라.', waitLabel:'준비 완료 ♫', firstSong:'첫 곡은 네게 맡기지.', idle:'좋아하는 곡을 골라 다오.',
    requestHeading:'한 곡 신청해라.', guideHeading:'첫 선곡이라면 잘 들어라.',
    guideFind:'곡명을 찾거나 YouTube 영상·재생목록 링크를 넣어라.',
    guideQueue:'신청한 순서대로 한 곡씩이다. 서두를 것 없다.',
    guideChat:'Chat에서 우사기에게 ‘웹’을 보내라. 개인 링크가 올 거다.',
    orderHint:'재생이 확인된 신청곡만 익명 순위에 오른다.',
    shareLabel:'음악방 주소다. 동료를 불러도 좋다.', searchBusy:'찾고 있다. 기다려라.', addBusy:'대기열에 넣고 있다.'
  });
  Object.assign(characterCopy.kurimanju,{
    searchFound:'캬하… 찾았다. 한 곡 골라 봐.', error:'흠… 재생 오류야. 확인해 줘.', blocked:'잠깐… 재생 허용이 필요해.',
    unknown:'흠… 재생 확인 중.', externalBody:'TV에서 고른 곡이야. 재생이 확인되면 신청곡에 자리를 내줘.',
    copySelected:'주소를 골랐어. Ctrl+C 또는 ⌘C로 복사해.', queueConnected:'크으… 연결됐어. 5초마다 확인 중.'
  });
  Object.assign(characterCopy.shisa,{
    searchFound:'샤부님, 찾았어요! 한 곡 골라 주세요~!', error:'재생 오류가 났어요. 확인 부탁드려요!', blocked:'재생을 허용해 주세요!',
    unknown:'재생 상태를 살피고 있어요!', externalBody:'TV 수동 선곡이에요. 재생이 확인되면 신청곡부터 틀어 드려요!',
    copySelected:'주소를 선택했어요. Ctrl+C 또는 ⌘C로 복사해 주세요.', copyDone:'음악방 주소를 복사했어요~!'
  });
  var lastFeedback = null;
  function textFor(key, fallback) { return active !== "usagi" && characterCopy[active] && characterCopy[active][key] || commonCopy[key] || fallback || ""; }
  function bind(id,key,fallback) { var node=document.getElementById(id); if(node) {node.setAttribute("data-tone-key",key);node.textContent=textFor(key,fallback);} }
  function say(raw,seed,error) {
    raw=String(raw); if(active === "usagi") return window.UsagiVoice ? window.UsagiVoice.say(raw,seed) : raw;
    var kind=error || /오류|실패|불가|만료|허용되지|한도/.test(raw) ? "error" : /대기열에 담|곡을 대기열/.test(raw) ? "added" : /신청 취소/.test(raw) ? "cancel" : /일시정지.*요청/.test(raw) ? "paused" : /다음 곡.*요청/.test(raw) ? "next" : "result";
    var lines=reactions[active][kind],hash=0;seed=String(seed||raw);for(var i=0;i<seed.length;i++)hash=(hash*31+seed.charCodeAt(i))>>>0;return lines[hash%lines.length]+"\n"+raw;
  }
  function feedback(raw,seed,error,targetId) { lastFeedback={raw:raw,seed:seed,error:error,targetId:targetId||"feedback"};var node=document.getElementById(lastFeedback.targetId);if(node)node.textContent=say(raw,seed,error); }
  function valid(value) { return Object.prototype.hasOwnProperty.call(themes, value); }
  function apply(value) {
    active = valid(value) ? value : 'usagi';
    var theme = themes[active]; document.body.setAttribute('data-theme', active);
    document.querySelectorAll('[data-theme-pick]').forEach(function(button) { button.setAttribute('aria-pressed',String(button.getAttribute('data-theme-pick') === active)); });
    document.querySelectorAll('[data-theme-text]').forEach(function(node) { var field=node.getAttribute('data-theme-text'); if(typeof theme[field] === 'string') node.textContent=theme[field]; });
    document.querySelectorAll('[data-room-sticker]').forEach(function(img){
      const role=img.getAttribute('data-room-sticker');
      const src=active==='chiikawa' && role==='guide' ? '/guide-friend.png' :
        active==='hachiware' && role==='playlist' ? '/playlist-wink.png' :
        '/'+active+'-'+role+'.webp';
      if(img.getAttribute('src')!==src){
        img.removeAttribute('src');
        img.src=src;
      }
    });
    document.querySelectorAll('.dance-friend').forEach(function(figure){
      figure.hidden=!figure.classList.contains('dance-'+active);
    });
    document.dispatchEvent?.(new Event('room-theme'));
    document.querySelectorAll('.brand img').forEach(function(img){img.src=theme.icon;img.alt=theme.name;});
    document.querySelectorAll('.empty-mascot').forEach(function(img){img.src=theme.empty;img.alt=theme.name;});
    document.querySelectorAll('[data-theme-source]').forEach(function(link){link.href=theme.source;});
    var icon=document.querySelector('link[rel="icon"]');if(icon)icon.href=theme.icon;
    document.title=theme.name+' · '+(document.getElementById('shared-title')?'전체 플리':'음악방');
    ['shared-art','current-art'].forEach(function(id){var current=document.getElementById(id);if(current && current.getAttribute('data-idle') === 'true')current.src=theme.art;});
    document.querySelectorAll('[data-tone-key]').forEach(function(node){node.textContent=textFor(node.getAttribute('data-tone-key'),node.textContent);});
    if(lastFeedback)feedback(lastFeedback.raw,lastFeedback.seed,lastFeedback.error,lastFeedback.targetId);
    var note=document.getElementById('theme-status');if(note)note.textContent=theme.name+' · '+theme.label+' 적용 중';
  }
  window.MusicTheme={current:function(){return themes[active];},text:textFor,bind:bind,say:say,feedback:feedback};
  try { active=localStorage.getItem(key)||'usagi'; } catch (_) {}
  apply(active);
  document.querySelectorAll('[data-theme-pick]').forEach(function(button){button.addEventListener('click',function(){var value=button.getAttribute('data-theme-pick');apply(value);try{localStorage.setItem(key,active);}catch(_){var note=document.getElementById('theme-status');if(note)note.textContent+=' · 저장할 수 없어 이 탭에서만 적용돼요.';}});});
  window.addEventListener('storage',function(event){if(event.key === key)apply(event.newValue);});
})();
