// 한국어가 원문이다. 영어일 때만 아래 표로 바꾼다. 표에 없는 글은 tools/bot.js 의 eng() 가 잡는다
(() => {
  const EN = {
    '쇼트트랙': 'SHORT TRACK', '쇼트트랙 경기 화면': 'Short track race view',
    '바퀴 남음': 'laps to go', '기세': 'Momentum', '체력': 'Stamina', '일시정지': 'Pause',
    '인코스로': 'Move inside', '아웃코스로': 'Move outside', '인코스': 'Inside', '아웃코스': 'Outside', '막기': 'Block', '추월': 'Pass', 
    '틈은 1초만 열린다. 먼저 파고들고, 먼저 막아라.': 'Gaps open for one second. Dive in first. Shut the door first.',
    '선수': 'Skaters', '종목': 'Event', '난이도': 'Level', '여자부': 'Women', '남자부': 'Men',
    '4바퀴 반 · 4명': '4.5 laps · 4 skaters', '9바퀴 · 4명': '9 laps · 4 skaters', '13바퀴 반 · 6명': '13.5 laps · 6 skaters', '계주 2000 m': 'Relay 2000 m', '18바퀴 · 4개국 4인조': '18 laps · 4 teams of 4',
    '대회': 'Cup', '신예': 'Rookie', '국가대표': 'National', '세계 정상': 'World class',
    '내 선수 카드': 'My skater card', '앱 소식 받기': 'Get app news', '그림을 길게 눌러 저장해도 된다.': 'You can also press and hold the picture to save it.', '공유하기': 'Share', '그림 저장': 'Save picture', '주소 복사': 'Copy link', '복사했다': 'Copied', '닫기': 'Close', '나도 선수 만들기': 'Make your own skater',
    '출전하기': 'Race', '이어 하기': 'Continue', '조작과 요령': 'How to race', '방문 집계 안내': 'Visit statistics',
    '인코스 · 아웃코스로 줄을 바꾼다': 'Change lanes, inside or outside', '코너': 'Corner', '꾹': 'Hold', '떼기': 'Let go', '긴 막대가 오면 꾹 눌러 버티고, 끝나면 떼서 치고 나간다. 안 누르면 바깥으로 밀린다. 직선은 알아서 달린다': 'Hold through the long bar to keep your edge, then let go at its end to shoot out. Miss it and you slide wide. Straights take care of themselves', '연습. 직선은 알아서 달린다. 코너에서만 꾹 누르고 끝에서 뗀다': 'Practice. Straights are automatic. Hold only in corners and let go at the end', '총소리가 나면 알아서 출발한다': 'You start by yourself on the gun', '더 빨리 달린다': 'Skate faster', '빠르게 더 오래 달린다': 'Stay fast for longer', '밀린다! 꾹': 'Sliding! Hold', '코너. 긴 막대가 오면 꾹, 끝나면 뗀다': 'Corner. Hold through the long bar, let go at its end', 
    '기세 한 칸으로 순간 가속. 결승선 앞에서는 날 내밀기, 계주에서는 밀어 주기': 'Spend one Momentum bar on a burst of speed. At the line it throws your blade, in the relay it pushes your teammate',
    '뒤에서 치고 나오는 상대의 길을 먼저 막는다. 성공하면 기세를 얻는다': 'Cut off a rival attacking from behind. A good block earns Momentum',
    '시점 바꾸기': 'Change camera',
    '앞사람 바로 뒤에 붙으면 바람을 덜 맞고': 'Tuck in right behind a rival to cut the wind and build', '가 찬다.': '.',
    '얼음에': 'A', '푸른 길': 'blue lane', '이 열리면 그쪽으로 추월할 틈이다.': ' on the ice shows where you can pass.',
    '화면 위': 'A red frame on the', '뒤 거울': 'rear mirror', '에 붉은 테가 뜨면 막을 때다. 나란해진 뒤에 막으면 반칙이다. 두 번이면 실격.': ' means block now. Blocking once they are level is a foul. Two fouls and you are out.',
    '코너를 안쪽에 붙어 돌면 길이 막혀 지키기 좋고, 넓게 들어가면 더 빠르다.': 'Hug the inside of a corner to defend. Enter wide to carry more speed.',
    '알겠어요': 'Got it', '잠시 멈춤': 'Paused', '계속하기': 'Resume', '처음부터 다시': 'Restart race', '종목 고르기': 'Change event', '소리': 'Sound', '다시 달리기': 'Race again', '얼음을 얼리는 중': 'Freezing the ice',
    '그래픽을 불러오지 못했어요. 새로고침하거나 최신 브라우저로 열어 주세요.': 'The graphics did not load. Refresh the page or try an up-to-date browser.', '이 브라우저는 3D 화면을 지원하지 않아요. 최신 크롬이나 사파리로 열어 주세요.': 'This browser does not support 3D graphics. Try an up-to-date Chrome or Safari.', '화면이 끊겼어요. 새로고침해 주세요.': 'The display was interrupted. Please refresh the page.',
    // 경기 중
    '실격': 'DQ', '도착': 'Done', '넘어짐': 'Down', '날 내밀기': 'Throw your blade', '교대 준비': 'Get ready', '밀어!': 'Push!', '막아!': 'Block!', '인코스 열림': 'Inside open', '아웃코스 열림': 'Outside open', '기세를 모아라': 'Build Momentum', '바람 막이 뒤 · 기세 충전 중': 'Drafting · building Momentum', '뒤': 'Gap',
    '기세 부족': 'No Momentum', '차단!': 'Blocked!', '기세 +1': 'Momentum +1', '막혔다': 'Shut out', '휘청!': 'Wobble!', '넘어졌다!': 'You fell!', '바로 일어난다': 'Getting back up', '반칙 경고': 'Foul', '두 번째 반칙': 'second foul', '한 번 더면 실격': 'one more and you are out', '상대 반칙': 'Rival foul', '늦은 가로막기': 'late block', '밀치기': 'pushing', '무리한 인코스': 'forced inside pass',
    '틈 돌파!': 'Through the gap!', '인코스 추월!': 'Inside pass!', '아웃코스 추월!': 'Outside pass!', '마지막 한 바퀴': 'Final lap', '랩': 'Lap', '교대 어긋남': 'Rough exchange', '좋은 교대': 'Good exchange', '완벽한 교대!': 'Perfect exchange!', '제자리에': 'Go to the start', '준비': 'Ready', 
    '반칙 두 번으로 실격됐다.': 'Disqualified for two fouls.',
    '연습 끝': 'Practice done', '딱!': 'Perfect', '좋다': 'Good', '빠르다': 'Early', '늦다': 'Late', '길이 열렸다. 지금 추월한다': 'A lane is open. Pass now', '뒤에서 온다. 길을 막는다': 'Rival attacking. Block now',
    // 결과
    '여자': 'Women', '남자': 'Men', '금메달': 'Gold', '은메달': 'Silver', '동메달': 'Bronze', '차단': 'Blocks', '최고 속도': 'Top speed', '가장 빠른 랩': 'Best lap', '새 최고 기록': 'New record', '최고 기록': 'Record',
    '예선': 'Heat', '준결승': 'Semifinal', '결승': 'Final', '준결승 진출': 'Into the semifinal', '결승 진출': 'Into the final', '탈락': 'Knocked out', '준결승으로': 'To the semifinal', '결승으로': 'To the final', '패자부활전': 'Second chance', '예선부터 다시': 'Back to the heats', '새 대회': 'New cup',
    '패자부활전이 한 번 남았다. 이 경기를 다시 달린다.': 'You have one second chance. Race this round again.', '패자부활전도 이미 썼다.': 'Your second chance is already used.',
    '내 최고 기록': 'Your record', '아직 기록이 없다. 첫 기록을 남겨 보자.': 'No record yet. Set the first one.', '예선, 준결승, 결승. 상위 절반만 다음 경기로 간다.': 'Heat, semifinal, final. Only the top half moves on.', '대회 최고 성적': 'Best cup result',
    '여자 선수를 불러오는 중': 'Loading the women', '남자 선수를 불러오는 중': 'Loading the men', '선수를 불러오지 못했다. 연결을 확인하고 다시 눌러 보자.': 'The skaters did not load. Check your connection and try again.',
    // 선수 생활
    '방식': 'Mode', '선수 생활': 'Career', '자유 경기': 'Free race', '훈련': 'Training', '훈련하기': 'Train', '남은 점수': 'Points left', '성장 점수': 'Growth points', '기본 능력': 'Basics', '장기': 'Specialties', '완성': 'Max', '완주': 'Finish', '등수': 'Place', 
    '힘': 'Power', '민첩': 'Agility', '줄을 빨리 바꾸고 기세가 빨리 찬다': 'Change lanes quicker and build Momentum faster',
    '아웃코스 질주': 'Outside runner', '바깥으로 크게 돌아 나가도 속도와 체력을 덜 잃는다': 'Lose less speed and stamina when you swing wide', '인코스 파고들기': 'Inside diver', '좁은 안쪽 틈도 열리고, 안쪽에 붙어도 밀려나지 않는다': 'Tighter inside gaps open up, and you hold the inside line', '네 발 코너링': 'Two-hand cornering', '코너에서 두 손을 짚어 더 눕고, 부딪쳐도 버틴다': 'Both hands down in corners to lean further and survive bumps', '번개 출발': 'Fast starter', '출발 가속이 세고 첫 바퀴에 체력을 아낀다': 'Explode off the line and save stamina on the first lap', '길목 지키기': 'Gatekeeper', '막기가 길어지고 다시 쓰기까지 짧아진다': 'Blocks last longer and recover sooner', '날 들이밀기': 'Blade thrower', '결승선에서 날이 더 멀리 나간다': 'Your blade reaches further at the line',
    '선수 만들기': 'Create your skater', '어린 시절 얼굴은 저절로 만들어진다. 열두 살부터 이 얼굴로 자란다.': 'Your childhood face is made for you. You start at twelve and grow into this one.', '고칠 곳': 'Part to edit', '이 얼굴로 시작': 'Start with this face', '저장': 'Save', '아무 얼굴': 'Random', '돌아가기': 'Back', '이름·얼굴 고치기': 'Edit name and face', '이름': 'Name',
    '얼굴': 'Face', '눈': 'Eyes', '코와 입': 'Nose, mouth', '색': 'Colour', '바탕': 'Base', '얼굴 폭': 'Width', '턱 폭': 'Jaw', '턱 길이': 'Chin', '볼살': 'Cheeks', '눈 크기': 'Size', '눈 사이': 'Spacing', '눈꼬리': 'Tilt', '눈썹 높이': 'Brows', '콧대': 'Bridge', '콧볼': 'Nostrils', '입 크기': 'Mouth', '입술': 'Lips', '피부': 'Skin', '머리': 'Hair', '눈동자': 'Iris', '앞머리': 'Fringe', '일자': 'Straight', '옆으로': 'Side', '가르마': 'Parted', '삐죽': 'Spiky', '주근깨': 'Freckles', '흉터': 'Scar', '수염': 'Beard', '없음': 'None', '있음': 'Yes',
    '동네 클럽 대회': 'Local club meet', '전국 유소년 대회': 'National youth meet', '주니어 대표 선발전': 'Junior team trials', '국가대표 선발전': 'National team trials', '세계 투어': 'World tour', '세계 겨울 대회': 'World winter games', '500 m 결승': '500 m final', '1000 m 결승': '1000 m final', '1500 m 결승': '1500 m final', '계주 결승': 'Relay final',
    '처음 나가는 대회다. 3위 안에 들면 시상대에 선다.': 'Your first meet. Finish in the top three to stand on the podium.', '전국에서 모인 또래들. 두 명만 결승에 간다.': 'The best kids in the country. Only two reach the final.', '메달을 따면 주니어 대표 선발전에 나갈 수 있다.': 'Win a medal to earn a place at the junior team trials.', '처음 뛰는 1000 m. 체력을 아껴야 끝까지 간다.': 'Your first 1000 m. Save your stamina for the finish.', '대표는 두 명뿐이다. {r}도 같은 자리를 노린다.': 'Only two make the team, and {r} wants a spot too.', '여섯 명 가운데 두 명만 국가대표 옷을 입는다.': 'Six skaters. Only two will wear the national suit.', '대표 옷을 입고 서는 첫 국제 무대. 3위 안에 들면 세계 대회로 간다.': 'Your first international race in the national suit. Finish in the top three to reach the world games.', '네 종목에 나간다. 금메달 하나면 세계 정상이다.': 'You race four events. One gold makes you world champion.', '두 번째 종목. 자리를 먼저 잡는 쪽이 유리하다.': 'Second event. Early position pays off.', '세 번째 종목. 마지막 세 바퀴에 승부가 난다.': 'Third event. The last three laps decide it.', '마지막은 계주. 오늘 {r}은 우리 편이다.': 'Last, the relay. Today {r} is on your side.',
    '첫 시상대. 감독이 전국 대회 명단에 이름을 올렸다.': 'Your first podium. The coach has entered you in the nationals.', '전국 대회 메달. 이제 다른 클럽도 이름을 안다.': 'A national medal. Other clubs know your name now.', '주니어 대표가 됐다. 다음은 어른들과 겨룬다.': 'You made the junior team. Next, you race the adults.', '세계 투어 시상대. 이제 남은 대회는 하나다.': 'A world tour podium. One event is left.', '주니어 대표': 'Junior team', '진 만큼 훈련해서 조금 빨라졌다.': 'You trained harder and got a little faster.', '훈련은 충분하다. 자리싸움을 노려 보자.': 'You are fit enough. Work on your position.', '동네 링크의 12살이 세계 정상에 섰다.': 'The kid from the local rink is on top of the world.', '금메달까지 한 걸음 남았다. 4년 뒤에 다시 도전한다.': 'One step short of gold. Try again in four years.',
    '다시 도전': 'Try again', '4년 뒤 대회로': 'Four years later', '다음 경기': 'Next race', '처음 화면': 'Main menu', '라이벌': 'Rival', '라이벌 전적': 'vs rival', '통과': 'Cleared', '네 종목': '4 events', '새 선수로 시작': 'New skater', '기록을 지우고 12살부터? 한 번 더 누르기': 'Erase and restart at 12? Tap again',
    '한강 클럽': 'Hangang Club', '대관령 클럽': 'Daegwallyeong Club', '무등 클럽': 'Mudeung Club', '해운대 클럽': 'Haeundae Club', '팔공 클럽': 'Palgong Club', '한라 클럽': 'Halla Club', '차은솔': 'Cha Eunsol', '차강현': 'Cha Ganghyeon', '노다인': 'Noh Dain', '민서율': 'Min Seoyul', '배지우': 'Bae Jiwoo', '유채린': 'Yoo Chaerin', '노건우': 'Noh Geonwoo', '민태겸': 'Min Taegyeom', '배시온': 'Bae Sion', '유한결': 'Yoo Hangyeol',
    // 경기장
    '얼음 위의 1초': 'ONE SECOND', '인코스를 노려라': 'GO INSIDE', '날 끝 승부': 'BY A BLADE',
    // 지어낸 이름
    '대한민국': 'Korea', '네덜란드': 'Netherlands', '이탈리아': 'Italy', '캐나다': 'Canada', '헝가리': 'Hungary', '카자흐스탄': 'Kazakhstan',
    '한유설': 'Han Yuseol', '서나린': 'Seo Narin', '문가온': 'Moon Gaon', '강해솔': 'Kang Haesol', '한도윤': 'Han Doyun', '서지훈': 'Seo Jihun', '문태오': 'Moon Taeo', '강이안': 'Kang Ian',
    '베르메이르': 'Vermeir', '더 보스': 'De Bos', '판 달런': 'Van Dalen', '호흐란트': 'Hoogland', '베르호번': 'Verhoven', '더 라위터': 'De Ruiter', '판 달': 'Van Daal', '미더마': 'Middema',
    '카펠리': 'Capelli', '몬타나리': 'Montanari', '그라시': 'Grassi', '루비니': 'Rubini', '로시니': 'Rossini', '벨루치': 'Bellucci', '콘티니': 'Contini', '마르케티': 'Marchetti',
    '샤르티에': 'Chartier', '맥레이': 'McRae', '뒤랑': 'Durand', '페리': 'Perry', '르블랑': 'Leblanc', '매켄지': 'Mackenzie', '트랑블레': 'Tremblay', '오코너': "O'Connor", '셀레시': 'Szelesi', '너지': 'Nagy', '누르베코바': 'Nurbekova', '아흐메토프': 'Akhmetov',
  };
  let s = {}; try { s = JSON.parse(localStorage.shorttrack || '{}'); } catch { }
  const q = new URLSearchParams(location.search).get('lang') || s.lang, en = window.EN = q ? q === 'en' : !/^ko/i.test(navigator.language);
  /** 글 하나 바꾸기 */
  window.$t = k => en && EN[k] || k;
  /** 순위: 2위 / 2nd */
  window.$n = n => en ? n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th') : n + '위';
  $t.keys = EN;
  if (!en) return;
  document.documentElement.lang = 'en'; document.title = 'Short Track';
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; n = w.nextNode();) { const k = n.data.trim(); if (EN[k]) n.data = n.data.replace(k, EN[k]); }
  for (const a of ['aria-label', 'data-t']) for (const e of document.querySelectorAll(`[${a}]`)) e.setAttribute(a, $t(e.getAttribute(a)));
})();
