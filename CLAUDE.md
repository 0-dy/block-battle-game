# 별빛 블록 대전 (block-battle-game, 임시 이름)

떨어지는 블록으로 줄을 지우는 최대 4인 대전 웹 게임. 사용자는 코딩 완전 초보라 쉬운 한국어로 설명할 것.
학원 디펜스(`chibi-defense-game`)와 폴더·저장소·주소 모두 별개. 디펜스 폴더는 건드리지 말 것.

## 규칙(정해진 것)
- 방 최대 4명. 줄을 지우면 살아있는 상대 중 **무작위 1명**에게 방해 블록.
- 공격량: 1줄 0, 2줄 1, 3줄 2, 4줄 4, 3연속 이상 +1. 받을 방해는 내 공격으로 먼저 상쇄.
- 바로 내리기(스페이스/⤓)는 즉시 고정하지 않고 바닥에서 0.5초 좌우·회전 가능(사용자 요청). 바닥에서 한 번 더 누르면 바로 고정.
- 탭/앱 전환: 혼자 하기는 자동 일시정지. 같이 하기는 10초 넘게 비우면 탈락(안 그러면 블록이 멈춰 안 죽고 가만히 우승함). 돌아왔을 때도 비운 시간을 다시 확인(폰은 뒤에서 타이머가 멈춤).
- '테트리스' 이름·블록 이름·외형·음악 사용 금지. 블록은 고유 이름(요술봉, 보석함, 왕관...)·파스텔 색·마법 무늬로.

## 구조
- `public/`만 공개(정적 에셋). Phaser 4.3, 빌드 없음. `index.html` → phaser.min.js, assets.js, game.js.
- 판 10x18 (+위 숨김 2줄), 칸 40px. 화면 **세로** 720x1280 FIT (사용자 요청으로 가로→세로 변경). 위: 상대 작은 판, 가운데: 판(왼쪽 보관·점수, 오른쪽 다음·캐릭터), 아래: 터치 버튼. 씬: Menu / Lobby / Game(mode solo|multi).
- 캐릭터(assets.js `AVATARS` + `chibiGirlSvg`): 2026-12-20 디펜스에서 가져온 그림을 버리고 새로 그림(사용자 요청). 4명 모두 다름: 0 분홍 양갈래+별 지팡이, 1 파랑 긴 머리+달 지팡이, 2 초록 단발+꽃, 3 노랑 옆 묶음+하트(윙크). 텍스처 girl0~3, 크기 160x192 유지.
- `server.js`: Worker가 `/ws?room=&name=`을 Durable Object `Room`으로 넘김. 나머지는 `env.ASSETS`.
- 디펜스와 달리 `wrangler.toml`에 `main = "server.js"` 필요. `new_sqlite_classes`(무료 플랜 조건).
- 메시지: client→ start/board/attack/dead/ping, server→ lobby/start/board/garbage/attacked/out/end/error.
- 반칙 막기(server.js): 공격 1번 최대 5줄, 5초에 20줄까지(넘치면 무시), 1초에 메시지 20개 넘으면 연결 끊음.
- 저장: localStorage `block_battle_save_v1` = `{best, name}`.
- 소리: `public/sound.js`(전역 `Sfx`, 디펜스 sound.js 엔진 재사용, Web Audio 합성). 효과음 + 독자 멜로디 BGM(F장조, 혼자 140/대전 156 템포). 볼륨 `block_battle_volume_v1`(0~1, % 표시). 🔊 버튼(메뉴 우상단, 게임 '멈춤' 왼쪽)을 누르면 소리 크기 막대 창이 열림, 바깥을 누르면 닫힘. 0%면 🔇.

## 테스트
- 혼자: `public`에서 `python -m http.server 8765`
- 같이: 루트에서 `npx wrangler dev` → 127.0.0.1:8787
