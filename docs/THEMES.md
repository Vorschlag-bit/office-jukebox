# 음악방 테마

홈과 `/queue`의 **오늘의 음악방 꾸미기**에서 선택합니다.

- 우사기: 기존 노란 간식방과 여러 우사기 그림을 유지합니다.
- 치이카와: 딸기우유 분홍색, 세로 줄무늬 헤더, 둥근 디저트 카드와 치이카와 그림입니다.
- 하치와레: 맑은 파란색, 구름 헤더, 비대칭 둥근 카드와 하치와레 그림입니다.

- 쿠리만쥬: 크림색 바탕에 쿠리만쥬와 디저트가 그려진 배경입니다.
- 시사: 살구색 바탕에 시사와 꽃, 간식이 그려진 배경입니다.
- 랏코: 연두색 초록 휴식방입니다. 테마 아이콘, 홈 헤더, 현재 곡 대기 화면, 빈 대기열과 댄스 카드에 각각 다른 그림을 사용합니다.

선택은 해당 브라우저·동일 출처의 localStorage에 저장합니다. 같은 출처의 홈/플리 탭은 변경을 즉시 반영하고 새로 열어도 유지합니다. IP 주소와 이름 주소는 서로 다른 출처이므로 이름 주소로 통일하는 편이 좋습니다. 다른 컴퓨터의 테마는 바꾸지 않습니다. 저장이 차단되면 이 탭에서만 적용합니다. 테마 선택은 제어 API를 호출하거나 재생 iframe을 재생성하지 않습니다. Chat 봇의 프로필과 말투는 그대로입니다.

## 그림 출처

배경을 저장소에 포함해 로컬에서 제공합니다. 화면을 흐리게 덮던 반투명 색상 막을 제거했고, 카드 배경은 읽기 쉽게 유지합니다.

- 치이카와: 3840×2161 별과 디저트 사이에서 다양한 표정을 짓는 치이카와 패턴. [게시 페이지](https://chiikawawallpaper.com/ja/desktop-wallpaper/chiikawa) · [원본](https://r2.chiikawawallpaper.com/wallpaper/desktop/20260516/ac687546be5b1ed160220430094f0632.jpg)
- 하치와레: 3840×2161 기타를 치고 사진을 찍는 하치와레의 연파랑 패턴. [게시 페이지](https://chiikawawallpaper.com/desktop-wallpaper/hachiware) · [원본](https://r2.chiikawawallpaper.com/wallpaper/desktop/20260514/33d9d667fefd62fbb1f050742cfb57e8.jpg)
- 쿠리만쥬와 시사 배경은 사용자가 제공한 3840×2161 JPEG 원본입니다.
- 랏코 배경은 사용자가 제공한 일러스트입니다. 이전 아이콘은 [GIPHY의 랏코 스티커](https://giphy.com/stickers/transparent-chiikawa-sariigif-Un4ZPcJ3p1zn1iPPQR)를 사용합니다. 헤더, 현재 곡 대기, 빈 대기열, 이전 정지 스티커는 각각 [노란 차](https://tenor.com/view/rakko-rakko-chiikawa-grimmj0w665-gif-5041913373116974405), [딸기 디저트](https://tenor.com/view/rakko-eat-chiikawa-cute-ice-cream-gif-4618008352061721876), [랏코 전신](https://tenor.com/view/chiikawa-rakko-1-posing-pose-gif-10397511285591429201), [랏코 클로즈업](https://tenor.com/view/rakko-chiikawa-chikawa-gif-happy-gif-6959968520415642096)을 바탕으로 편집한 투명 PNG입니다.
- 쿠리만쥬와 시사의 투명 전신·간식 그림은 [애니 공식 캐릭터 소개와 홈페이지](https://www.anime-chiikawa.jp/chara.html)를 참고했습니다. 시사의 작은 스티커 그림은 [공식 영문 캐릭터 소개](https://www.chiikawaofficial.com/characters/)에서 가져왔습니다. 시사의 기모노 그림은 기존 테마 아이콘을 원본으로 배경을 제거했습니다.
- 얼굴 PNG: [치이카와 공식 마켓](https://chiikawamarket.jp/collections/chiikawa), [하치와레 공식 마켓](https://chiikawamarket.jp/collections/hachiware)

캐릭터·원본 그림의 권리는 각 권리자에게 있습니다. 이미지 공개가 이용허락을 의미하지 않습니다. 우사기 그림의 출처는 README에 유지합니다.

## 캐릭터 말투

치이카와는 짧은 감탄과 머뭇거림(와아…/응…/에헤헤…), 하치와레는 발견·공감·되묻는 말투(그런 거구나/~라는 거야?!/뭔가 좋은 느낌)를 한국어 창작 문구로 반영합니다. 공식 대사의 고정 번역은 아닙니다. [애니 공식 소개](https://www.anime-chiikawa.jp/)와 [하치와레 표현 해설](https://realsound.jp/book/2026/09/post-2530646.html)을 참고했습니다.

홈 제목·소개·대기 안내·연결·검색 안내·재생 상태·오류/복구·정지 확인·푸터와 Queue의 상태·연결·주소 복사 안내에 적용합니다. 신청 결과는 캐릭터와 상황에 맞는 반응을 붙이되 서버가 보낸 원문과 오류 코드는 그대로 보존합니다. 상태 폴링은 무작위 문구를 바꾸지 않습니다. 테마 변경 시 이미 표시된 상태와 결과도 다시 표현하며, 곡명/검색 결과/오류 원문은 바꾸지 않습니다. 미확인 재생을 재생 중으로 표현하거나 오류가 해결됐다고 표시하지 않습니다. 버튼 명령과 정지 시 대기열 삭제 안내는 유지합니다. Chat 봇과 독립 재생기의 기존 우사기 말투는 이 웹 테마 변경에 영향을 받지 않습니다.

## 한국어 말투 세부 조정

하치와레는 결론을 먼저 말하고 대상을 뒤에서 덧붙이는 호흡을 사용합니다. 예: “발견했어? 좋아하는 노래”, “기대된다, 다음 곡도!”. `고거·고냥·고런`은 상황에 맞게 직접 작성하며 모든 `그` 글자를 기계적으로 바꾸지 않습니다. “고거잖아, 고거!!” 같은 되짚기와 친구에게 말을 거는 리듬을 섞었습니다.

치이카와는 긴 문장을 더듬는 방식에서 짧은 감탄·호흡(응… / 와…아…! / 으으…) 중심으로 바꾸었습니다. 필요한 사용법은 괄호 안 안내로 따로 적습니다. 페이지 제목·대기·연결·복구·주소 복사·신청 안내·검색 후보 안내·결과 반응에 반영합니다. 곡 제목, 서버 결과 원문, 오류 코드와 재생 상태의 불확실성은 그대로 보존합니다.

[공식 캐릭터 소개](https://www.anime-chiikawa.jp/chara.html)와 한국어 팬 말투 사례([고거·되짚기](https://www.inven.co.kr/board/maple/5974/7295049), [고냥·고래](https://gall.dcinside.com/mgallery/board/view/?id=chiikawa&no=6396&page=1)), [치이카와의 짧은 발화 정리](https://chiikawa.fandom.com/ko/wiki/치이카와)를 참고했습니다. 사용자의 도치·발음 선호를 함께 반영한 창작 UI 문구이며 공식 대사나 고정 번역이라고 주장하지 않습니다.

## 여섯 친구의 움직이는 스티커

홈의 테마 선택 아래와 전체 플리 헤더 아래에 선택한 테마의 캐릭터 한 명만 표시합니다. GIF는 로컬에서 제공하며 표시 크기보다 큰 해상도를 유지합니다.

| 캐릭터 | 제공 크기 | 프레임 수 | 출처 |
| --- | --- | --- | --- |
| 우사기 | 258×258 | 13 | 사용자 제공 회전 춤 |
| 치이카와 | 300×276 | 20 | [nagano의 GIPHY 스티커](https://giphy.com/stickers/dance-kawaii-nagano-axHMcU7f1DaWBUFMdN) |
| 하치와레 | 282×282 | 8 | 사용자 제공 스텝 |
| 쿠리만쥬 | 240×240 | 14 | 테마 아이콘을 참고해 생성한 8개 포즈로 만든 투명 좌우 스텝 춤 루프 |
| 시사 | 252×236 | 61 | [Tenor](https://tenor.com/view/chiikawa-shisa-shisa-chiikawa-chiikawa-shisa-kurimanju-gif-4100850006385999935) |
| 랏코 | 289×275 | 44 | [Tenor 원본](https://tenor.com/view/rakko-rakko-dance-rakko-chiikawa-gif-8973235733543682922)에서 랏코만 분리한 투명 루프 |

‘움직임 쉬기’로 정지 얼굴 그림으로 바꾸고 ‘다시 춤추기’로 복원할 수 있습니다. 선택은 같은 출처의 브라우저에 저장·탭 간 동기화합니다. 별도 선택이 없으면 운영체제의 동작 줄이기 설정을 따릅니다. 탭이 숨겨지거나 스티커가 화면 밖으로 나가면 정지 그림으로 전환해 불필요한 GIF 디코딩을 줄입니다. 재생 제어·신청·YouTube 검색 API를 호출하지 않습니다. 시사 스티커는 연두 배경을 제거한 손동작 춤 GIF로, 특정 오키나와 장면 여부는 확인되지 않았습니다.

## 음악방과 리캡의 추가 그림

- [공식 마켓](https://chiikawamarket.jp/collections/usagi) 캐릭터 메뉴의 03usagi, 05kurimanju, 06rakko, 07sisa PNG를 춤을 쉴 때만 사용합니다. 치이카와와 하치와레는 기존 얼굴을 유지합니다.
- [애니메이션 공식 홈페이지](https://www.anime-chiikawa.jp/)의 images 아래 bg_top_*_01은 테마 전신, img_chara_01~03은 대기열, bg_foot_*는 월간 카드의 자동차입니다. 랏코와 자동차는 정지 그림 한 칸만 표시합니다. 캐릭터 저작권은 원권리자에게 있으며 소프트웨어 라이선스에 포함되지 않습니다.

공유 음악방은 원래의 테마별 배경을 사용합니다. 로고는 배경의 작은 삽화, 배너는 가운데 장면, 선택기는 사용자가 제공한 맥도날드 협업 그림을 원형 프로필로 표시합니다. 재생 대기는 우사기·치이카와·하치와레의 자동차 또는 쿠리만쥬·시사·랏코의 간식 그림, 재생 중에는 영상 썸네일을 표시합니다. 리캡 자동차 그림은 각 원본의 절반 너비와 높이 비율을 유지하며 고정된 정사각형 영역에 놓입니다.

- 치이카와 사용 안내와 하치와레 전체 플리는 [애니메이션 홈페이지](https://www.anime-chiikawa.jp/)의 loading/chiikawa.png와 bg_top_hachiware_02.png를 사용합니다. 나머지 스티커는 [Chiikawa Wallpaper](https://chiikawawallpaper.com/ja/png)의 WebP 그림입니다. 그림은 원권리자 소유입니다.

- [usagi-pick](https://r2.chiikawawallpaper.com/wallpaper/20260914/08dedd1fd678d598b4aa1c2a14f28909_thumb_w400.webp)
- [usagi-playlist](https://r2.chiikawawallpaper.com/wallpaper/20260914/a8de51c33e574104e0acf3e045292d69_thumb_w400.webp) · [usagi-guide](https://r2.chiikawawallpaper.com/wallpaper/20260914/30959040b1228792e8701ac0e43492a1_thumb_w400.webp) · [usagi-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260913/4656804e239c2547482382bd989d3b84_thumb_w400.webp)
- [chiikawa-playlist](https://r2.chiikawawallpaper.com/wallpaper/20260914/f862c322bb3a5fa3740e06981fe52bfb_thumb_w400.webp) · [chiikawa-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260913/db957ae3c83b91a931a8f8c5b8ff0848_thumb_w400.webp)
- [hachiware-guide](https://r2.chiikawawallpaper.com/wallpaper/20260915/196f58d414178ce8693c36d1bb4ca60c_thumb_w400.webp) · [hachiware-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260914/a5c43b00cd698f7134a9906da2c4b916_thumb_w400.webp)
- [kurimanju-playlist](https://r2.chiikawawallpaper.com/wallpaper/20260924/13a901784702bf7d3024962a6c719f81_thumb_w400.webp) · [kurimanju-guide](https://r2.chiikawawallpaper.com/wallpaper/20260923/2a6f185eeddde10e344c5e7a20cdfa83_thumb_w400.webp) · [kurimanju-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260924/dfcaa5f6f33168b4b6ffa6982613b704_thumb_w400.webp)
- [shisa-playlist](https://r2.chiikawawallpaper.com/wallpaper/20260924/0e3693a65121cc48eef301b1a625d4be_thumb_w400.webp) · [shisa-guide](https://r2.chiikawawallpaper.com/wallpaper/20261031/75c0654373b33ac90e2250242333c845_thumb_w400.webp) · [shisa-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260924/d8e4d25f47f9343e909c0935731eb52f_thumb_w400.webp)
- [rakko-playlist](https://r2.chiikawawallpaper.com/wallpaper/20261031/5b281fe864367bcaa3e67454994eefd9_thumb_w400.webp) · [rakko-guide](https://r2.chiikawawallpaper.com/wallpaper/20260924/ccaaa9d5d3cad2cbce756ce0724d2d69_thumb_w400.webp) · [rakko-welcome](https://r2.chiikawawallpaper.com/wallpaper/20260924/5c4b23c9a09e01a0f3ecbe96caa48edd_thumb_w400.webp)

조회한 리캡의 연도와 관계없이 12월에는 크리스마스 배경을, 1~11월에는 사용자가 제공한 세 친구 배경을 표시합니다. 시사 춤은 브라우저에서 외곽의 연두색 잔상을 줄이고 화면에 표시하는 동안 처리한 프레임을 재사용합니다.

월간 리캡 제목은 개구체(Gaegu)를 사용하며 글꼴을 불러오지 못하면 주아체와 시스템 글꼴 순으로 표시합니다. 월 선택과 꽃가루 설정, 새로고침은 한 줄로 배치하고 화면 너비가 780px 이하이면 제목만 윗줄로 이동합니다.
