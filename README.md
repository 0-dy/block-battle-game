# 별빛 블록 대전 (임시 이름)

위에서 떨어지는 마법 블록으로 줄을 채워 지우는 대전 게임. 최대 4명이 한 방에서 같이 해요.
줄을 지우면 **살아있는 상대 중 무작위 한 명**에게 방해 블록이 가요.

## 파일
- `public/` : 게임 화면 (index.html, phaser.min.js, assets.js, game.js). 그림은 전부 assets.js 안의 코드 SVG.
- `server.js` : 같이 하기 서버 (Cloudflare Worker + Durable Object, WebSocket Hibernation)
- `wrangler.toml` : Cloudflare 설정. 디펜스와 달리 `main = "server.js"`가 **꼭 필요**해요 (방 서버 때문).

## 조작
- PC: ← → 이동 · ↑ 또는 X 회전 · Z 반대 회전 · ↓ 천천히 내리기 · 스페이스 바로 내리기 · C 보관 · P 멈춤
- 폰(세로): 판 아래 왼쪽 ◀ ▶ ▼, 오른쪽 ⟳ ⟲ ⤓ 보관. 판을 톡 쳐도 회전.

## 내 컴퓨터에서 해 보기
- 혼자 하기만: `public` 폴더에서 `python -m http.server 8765` → http://localhost:8765
- 같이 하기까지: 이 폴더에서 `npx wrangler dev` → http://127.0.0.1:8787 (창 두 개로 방 만들기/참가)

## 인터넷에 올리기 (처음 한 번)
1. GitHub에서 새 저장소 만들기: 오른쪽 위 **+** → **New repository** → 이름 `block-battle-game` → **Create repository**
2. 새 저장소 화면에서 **uploading an existing file** 누르기 → 이 폴더의 `public` 폴더, `server.js`, `wrangler.toml`, `README.md`, `.gitignore`를 끌어다 놓기 → **Commit changes**
   (폴더째 끌어다 놓아야 `public/` 안에 들어가요. `.wrangler` 폴더는 올리지 마세요)
3. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Import a repository** → GitHub의 `block-battle-game` 선택
4. 설정에서 Deploy command가 `npx wrangler deploy`인지 확인 → **Deploy**
5. 끝나면 `https://block-battle-game.<내 계정>.workers.dev` 주소가 생겨요. 이후엔 GitHub에 올릴 때마다 자동 배포.

무료 플랜에서 돼요 (SQLite 방식 Durable Object 사용).
