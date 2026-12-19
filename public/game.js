// 별빛 블록 대전 - 떨어지는 마법 블록으로 줄을 채워 지우는 대전 게임

const COLS = 10;          // 가로 칸
const VIS = 18;           // 보이는 세로 칸
const HID = 2;            // 위쪽 안 보이는 칸 (블록이 나오는 곳)
const ROWS = VIS + HID;
const W = 720, H = 1280; // 세로 화면
const CX = W / 2, CY = H / 2;
const CELL = 40;
const BX = 160, BY = 250; // 판 왼쪽 위
const DAS = 160, ARR = 45, LOCK_MS = 500, LOCK_RESETS = 15;
const SAVE_KEY = 'block_battle_save_v1';
const FONT = 'Arial, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

function loadSave() {
    try { return Object.assign({ best: 0, name: '' }, JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); }
    catch (e) { return { best: 0, name: '' }; }
}
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { } }

function txt(scene, x, y, s, size, color, opts) {
    return scene.add.text(x, y, s, Object.assign({
        fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: color || '#ffffff',
        stroke: '#2a1640', strokeThickness: Math.max(2, Math.round(size / 6)), align: 'center'
    }, opts || {})).setOrigin(0.5);
}

// 둥근 버튼 (메뉴용)
function makeButton(scene, x, y, w, h, label, color, onClick, size) {
    const c = scene.add.container(x, y);
    const g = scene.add.graphics();
    const draw = (hover) => {
        g.clear();
        g.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 18);
        g.fillStyle(color, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
        g.lineStyle(3, 0xffffff, hover ? 1 : 0.7).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
    };
    draw(false);
    const t = txt(scene, 0, 0, label, size || 26);
    const z = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
    // 마우스를 올리면 살짝, 누르고 있으면 조금 더 커짐
    const grow = (s) => { scene.tweens.killTweensOf(c); scene.tweens.add({ targets: c, scale: s, duration: 90 }); };
    z.on('pointerover', () => { draw(true); grow(1.06); });
    // 버튼 위에서 누르기 시작한 경우만 눌린 것으로 침 (판을 누르던 손가락을 결과 화면 버튼 위에서 떼도 안 눌리게)
    let down = false;
    z.on('pointerout', () => { down = false; draw(false); grow(1); });
    z.on('pointerdown', () => { down = true; grow(1.12); });
    z.on('pointerup', () => { if (!down) return; down = false; scene.tweens.killTweensOf(c); c.setScale(1); Sfx.click(); onClick(); });
    c.add([g, t, z]);
    c.label = t;
    return c;
}

// 🔊 버튼: 누르면 소리 크기 막대가 열림
function makeSoundButton(scene, x, y) {
    const label = () => (Sfx.muted || Sfx.volume === 0 ? '🔇' : '🔊');
    let pop = null;
    const close = () => { if (pop) { pop.destroy(); pop = null; } };
    const b = makeButton(scene, x, y, 80, 56, label(), 0x7a6a99, () => {
        if (pop) return close();
        pop = makeVolumePopup(scene, Math.min(x, W - 200), y + 110, () => b.label.setText(label()), close);
    }, 28);
    return b.setDepth(30);
}

// 소리 크기 막대 (왼쪽 끝 0% ~ 오른쪽 끝 100%). 누르거나 끌어서 조절. 바깥을 누르면 닫힘
function makeVolumePopup(scene, cx, cy, onChange, close) {
    const c = scene.add.container(0, 0).setDepth(70);
    const shade = scene.add.zone(CX, CY, W, H).setInteractive();
    shade.on('pointerup', () => { if (!dragging) close(); }); // 막대를 끌다가 밖에서 손을 떼도 닫히지 않게
    const g = scene.add.graphics();
    g.fillStyle(0x140e26, 0.95).fillRoundedRect(cx - 180, cy - 65, 360, 130, 18);
    g.lineStyle(3, 0xffb8e6, 1).strokeRoundedRect(cx - 180, cy - 65, 360, 130, 18);
    const w = 280, sx = cx - w / 2, sy = cy + 22;
    const v0 = Sfx.muted ? 0 : Sfx.volume;
    const label = txt(scene, cx, cy - 32, '', 26);
    const track = scene.add.rectangle(sx, sy, w, 14, 0x1b1430).setOrigin(0, 0.5).setStrokeStyle(2, 0xc7a3ff);
    const fill = scene.add.rectangle(sx, sy, w * v0, 14, 0xffd45e).setOrigin(0, 0.5);
    const knob = scene.add.circle(sx + w * v0, sy, 18, 0xffffff).setStrokeStyle(4, 0xff7eb6);
    const hit = scene.add.zone(cx, sy, w + 50, 60).setInteractive({ useHandCursor: true });
    const show = (v) => { label.setText(`소리 크기 ${Math.round(v * 100)}%`); fill.width = w * v; knob.x = sx + w * v; };
    show(v0);
    let dragging = false;
    const set = (px) => {
        const v = Phaser.Math.Clamp((px - sx) / w, 0, 1);
        Sfx.setVolume(v);
        show(v);
        onChange();
    };
    const move = (p) => { if (dragging) set(p.worldX); };
    const up = () => { if (dragging) { dragging = false; Sfx.click(); } };
    hit.on('pointerdown', (p) => { dragging = true; set(p.worldX); });
    scene.input.on('pointermove', move);
    scene.input.on('pointerup', up);
    c.once('destroy', () => { scene.input.off('pointermove', move); scene.input.off('pointerup', up); });
    c.add([shade, g, label, track, fill, knob, hit]);
    return c;
}

// 글자 입력 창 (window.prompt는 일부 앱 속 브라우저에서 막혀서 직접 만듦)
function askText(title, value, maxLen, done) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;background:rgba(20,10,40,.7);display:flex;align-items:center;justify-content:center;z-index:10';
    wrap.innerHTML = `<form style="background:#2b1d4a;border:3px solid #ffb8e6;border-radius:18px;padding:20px 24px;text-align:center;color:#fff;font:bold 18px Arial,sans-serif;max-width:90vw">
        <div style="margin-bottom:14px"></div>
        <input maxlength="${maxLen}" autocomplete="off" style="font:bold 22px Arial,sans-serif;padding:8px;border-radius:10px;border:0;width:230px;max-width:70vw;text-align:center;user-select:text;-webkit-user-select:text">
        <div style="margin-top:16px;display:flex;gap:12px;justify-content:center">
            <button type="button" class="ask-btn" style="font:bold 18px Arial,sans-serif;padding:8px 22px;border-radius:12px;border:0;background:#7a6a99;color:#fff">취소</button>
            <button type="submit" class="ask-btn" style="font:bold 18px Arial,sans-serif;padding:8px 22px;border-radius:12px;border:0;background:#ff7eb6;color:#fff">확인</button>
        </div></form>`;
    wrap.querySelector('div').textContent = title;
    // Phaser는 화면 전체의 터치/클릭을 듣기 때문에, 막지 않으면 창 아래 게임 버튼까지 눌림
    ['mousedown', 'mouseup', 'touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup']
        .forEach(ev => wrap.addEventListener(ev, e => e.stopPropagation()));
    const input = wrap.querySelector('input');
    input.value = value || '';
    const close = (v) => { wrap.remove(); Sfx.click(); done(v); };
    wrap.querySelector('form').onsubmit = (e) => { e.preventDefault(); close(input.value); };
    wrap.querySelector('button[type=button]').onclick = () => close('');
    input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') close(''); };
    document.body.appendChild(wrap);
    input.focus();
}

// ---------------- 네트워크 (같이 하기) ----------------
const Net = {
    ws: null, handler: null, room: '', me: '', lobby: null, pingTimer: null,
    connect(room, name) {
        this.close();
        this.room = room; this.lobby = null; this.me = '';
        const proto = location.protocol === 'https:' ? 'wss' : 'ws';
        let ws;
        try {
            ws = new WebSocket(`${proto}://${location.host}/ws?room=${encodeURIComponent(room)}&name=${encodeURIComponent(name)}`);
        } catch (e) {
            setTimeout(() => this.handler && this.handler({ t: 'closed' }), 0);
            return;
        }
        this.ws = ws;
        ws.onmessage = (e) => {
            let m; try { m = JSON.parse(e.data); } catch (err) { return; }
            if (m.t === 'pong') return;
            if (m.t === 'lobby') { this.lobby = m; this.me = m.you; }
            if (this.handler) this.handler(m);
        };
        ws.onclose = () => {
            if (this.ws !== ws) return;
            this.ws = null;
            clearInterval(this.pingTimer);
            if (this.handler) this.handler({ t: 'closed' });
        };
        clearInterval(this.pingTimer);
        this.pingTimer = setInterval(() => this.send({ t: 'ping' }), 25000);
    },
    send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
    close() {
        clearInterval(this.pingTimer);
        const ws = this.ws; this.ws = null;
        if (ws) ws.onmessage = null; // 예전 방의 늦게 온 메시지 무시
        if (ws) try { ws.close(); } catch (e) { }
    }
};

function randomRoomCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
}

// ---------------- 메뉴 ----------------
class MenuScene extends Phaser.Scene {
    constructor() { super('Menu'); }
    preload() { preloadAssets(this); }
    init(data) { this.notice = (data && data.notice) || ''; }
    create() {
        makeTextures(this);
        Net.close(); Net.handler = null;
        this.save = loadSave();
        this.add.image(CX, CY, 'bg');
        this.add.particles(0, 0, 'spark', {
            x: { min: 0, max: W }, y: { min: 0, max: H }, lifespan: 1600,
            scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 },
            frequency: 120, blendMode: 'ADD'
        });

        // 떨어지는 장식 블록
        for (let i = 0; i < 10; i++) {
            const b = this.add.image(Phaser.Math.Between(40, W - 40), Phaser.Math.Between(-H, 0), 'blk' + (1 + i % 7))
                .setDisplaySize(56, 56).setAlpha(0.35);
            this.tweens.add({
                targets: b, y: H + 60, angle: Phaser.Math.Between(-90, 90), duration: Phaser.Math.Between(7000, 12000),
                repeat: -1, delay: Phaser.Math.Between(0, 4000)
            });
        }

        txt(this, CX, 200, '별빛 블록 대전', 76, '#ffe9a8', { strokeThickness: 10 });
        txt(this, CX, 300, '마법 블록으로 줄을 채워 지우고,\n친구에게 방해 블록을 보내요!', 26, '#ffd6f0');

        AVATARS.forEach((a, i) => {
            const g = this.add.image(120 + i * 160, 1010, 'girl' + i).setScale(0.8);
            this.tweens.add({ targets: g, y: 995, duration: 900 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        });

        makeButton(this, CX, 480, 460, 96, '혼자 하기', 0xff7eb6, () => { Net.close(); Net.handler = null; this.scene.start('Game', { mode: 'solo' }); }, 38);
        makeButton(this, CX, 600, 460, 96, '방 만들기 (최대 4명)', 0x5aa8ff, () => this.goOnline(randomRoomCode()), 34);
        makeButton(this, CX, 720, 460, 96, '방 참가하기', 0x45c890, () => askText('친구에게 받은 방 코드 4자리', '', 6, (v) => {
            const code = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
            if (code) this.goOnline(code);
        }), 34);

        this.nameText = txt(this, CX, 820, '', 26, '#ffffff');
        this.nameText.setInteractive({ useHandCursor: true }).on('pointerup', () => this.askName());
        this.refreshName();
        txt(this, CX, 875, `최고 점수: ${this.save.best}`, 26, '#ffe9a8');
        txt(this, CX, 1190, 'PC: ← → 이동 · ↑/X 회전 · Z 반대 회전\n↓ 천천히 · 스페이스 바로 내리기 · C 보관 · P 멈춤', 20, '#cdbbe8', { strokeThickness: 3 });

        this.noticeText = txt(this, CX, 390, this.notice, 24, '#ffb3b3');
        makeSoundButton(this, 666, 40);
        Sfx.playMusic(140);
    }
    refreshName() {
        this.nameText.setText(`내 이름: ${this.save.name || '(없음)'}  ✏️ 바꾸기`);
    }
    askName(then) {
        askText('같이 할 때 보일 이름 (최대 8글자)', this.save.name, 8, (v) => {
            const n = v.trim().slice(0, 8);
            if (n) { this.save.name = n; writeSave(this.save); this.refreshName(); }
            if (then && this.save.name) then();
        });
    }
    goOnline(code) {
        if (!this.save.name) return this.askName(() => this.goOnline(code));
        const name = this.save.name;
        this.noticeText.setText('연결하는 중...').setColor('#ffffff');
        let gotError = false;
        Net.handler = (m) => {
            if (m.t === 'lobby') { this.scene.start('Lobby'); }
            else if (m.t === 'error') { gotError = true; this.noticeText.setText(m.msg).setColor('#ffb3b3'); }
            else if (m.t === 'closed' && !gotError) {
                this.noticeText.setText('같이 하기 서버에 연결하지 못했어요').setColor('#ffb3b3');
            }
        };
        Net.connect(code, name);
    }
}

// ---------------- 대기실 ----------------
class LobbyScene extends Phaser.Scene {
    constructor() { super('Lobby'); }
    preload() { preloadAssets(this); }
    create() {
        makeTextures(this);
        this.add.image(CX, CY, 'bg');
        txt(this, CX, 110, '대기실', 50, '#ffe9a8');
        txt(this, CX, 210, `방 코드:  ${Net.room}`, 56, '#ffffff', { strokeThickness: 8 });
        txt(this, CX, 280, '친구에게 이 코드를 알려 주세요 (최대 4명)', 24, '#ffd6f0');

        this.slots = [];
        for (let i = 0; i < 4; i++) {
            const x = 200 + (i % 2) * 320, y = 490 + Math.floor(i / 2) * 330;
            const g = this.add.graphics();
            g.fillStyle(0x140e26, 0.7).fillRoundedRect(x - 140, y - 150, 280, 300, 22);
            g.lineStyle(4, AVATAR_HEX[i], 0.9).strokeRoundedRect(x - 140, y - 150, 280, 300, 22);
            const img = this.add.image(x, y - 15, 'girl' + i).setScale(1);
            const name = txt(this, x, y + 115, '', 28);
            const tag = txt(this, x, y - 128, '', 22, '#ffe9a8').setDepth(2);
            this.slots.push({ img, name, tag });
        }
        this.status = txt(this, CX, 1030, '', 26, '#ffffff', { wordWrap: { width: 640 } });
        this.startBtn = makeButton(this, 500, 1150, 300, 90, '시작!', 0xff7eb6, () => Net.send({ t: 'start' }), 38);
        makeButton(this, 200, 1150, 240, 90, '나가기', 0x7a6a99, () => this.scene.start('Menu'), 32);

        Net.handler = (m) => {
            if (m.t === 'lobby') this.refresh();
            else if (m.t === 'start') this.scene.start('Game', { mode: 'multi', players: m.players });
            else if (m.t === 'error') this.status.setText(m.msg);
            else if (m.t === 'closed') this.scene.start('Menu', { notice: '연결이 끊겼어요' });
        };
        this.refresh();
    }
    refresh() {
        const L = Net.lobby;
        if (!L) return;
        const bySlot = {};
        L.players.forEach(p => { bySlot[p.slot] = p; });
        this.slots.forEach((s, i) => {
            const p = bySlot[i];
            s.img.setAlpha(p ? 1 : 0.18);
            s.name.setText(p ? p.name + (p.id === L.you ? ' (나)' : '') : '빈 자리');
            s.tag.setText(p && p.id === L.host ? '★ 방장' : '');
        });
        const isHost = L.host === L.you;
        this.startBtn.setVisible(isHost && !L.playing);
        if (L.playing) this.status.setText('지금 다른 사람들이 게임 중이에요. 끝나면 같이 할 수 있어요');
        else if (isHost) this.status.setText(L.players.length < 2 ? '혼자서도 시작할 수 있지만, 친구를 기다려 봐요!' : `${L.players.length}명 모였어요. 시작을 눌러요!`);
        else this.status.setText('방장이 시작하기를 기다리는 중...');
    }
}

// ---------------- 게임 ----------------
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, 1]];
const ATTACK = [0, 0, 1, 2, 4];
const MINI_COLORS = [0, ...PIECES.map(p => parseInt(p.color.slice(1), 16)), parseInt(CURSE.color.slice(1), 16)];
const SCORE = [0, 100, 300, 500, 800];

class GameScene extends Phaser.Scene {
    constructor() { super('Game'); }
    init(data) {
        this.mode = data.mode || 'solo';
        this.players = data.players || [];
    }
    preload() { preloadAssets(this); }

    create() {
        makeTextures(this);
        this.save = loadSave();
        this.add.image(CX, CY, 'bg');

        // 상태
        this.grid = [];
        for (let r = 0; r < ROWS; r++) this.grid.push(new Array(COLS).fill(0));
        this.bag = []; this.queue = [];
        this.hold = -1; this.holdUsed = false;
        this.score = 0; this.lines = 0; this.combo = 0;
        this.pending = [];          // 받을 방해 블록 묶음
        this.playing = false; this.paused = false; this.over = false;
        this.fallTimer = 0; this.lockTimer = 0; this.lockResets = 0; this.lowestY = 0;
        this.held = new Set(); this.dasDir = 0; this.dasTimer = 0;
        this.dirty = true;
        // 같은 게임 화면을 다시 쓰므로 지난 판 표시를 지움 (안 지우면 두 번째 판부터 결과 화면·나가기 창이 안 뜸)
        this.resultShown = false; this.leaveLayer = null; this.pauseLayer = null; this.hiddenAt = 0;

        this.drawBoardFrame();
        this.makeCells();
        this.makeSidePanels();
        this.makeTouchControls();
        this.makeKeyboard();

        this.burst = this.add.particles(0, 0, 'spark', {
            lifespan: 600, speed: { min: 60, max: 260 }, scale: { start: 0.8, end: 0 },
            alpha: { start: 1, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(20);

        if (this.mode === 'multi') this.setupMulti();

        // 탭을 바꾸면: 혼자 하기는 자동 일시정지, 같이 하기는 10초 넘게 비우면 탈락
        // (안 그러면 블록이 멈춰서 절대 안 죽고, 남들이 다 지면 가만히 있다가 우승함)
        const AWAY_MS = 10000;
        const awayOut = () => {
            if (!this.playing || this.over) return;
            this.gameOver();
            this.msgText.setText('자리를 오래 비워서\n탈락...').setFontSize(44);
        };
        this.onVis = () => {
            if (this.mode === 'solo') { if (document.hidden && this.playing && !this.over) this.setPaused(true); return; }
            if (document.hidden) {
                this.hiddenAt = Date.now();
                this.awayTimer = setTimeout(awayOut, AWAY_MS);
            } else {
                clearTimeout(this.awayTimer);
                // 폰은 뒤로 가면 타이머까지 멈추기도 해서, 돌아왔을 때 비운 시간을 다시 확인
                if (this.hiddenAt && Date.now() - this.hiddenAt >= AWAY_MS) awayOut();
                this.hiddenAt = 0;
            }
        };
        document.addEventListener('visibilitychange', this.onVis);
        // 다른 창을 누르면 키를 뗀 신호가 안 와서 블록이 계속 미끄러지는 것 방지
        this.onBlur = () => { this.held.clear(); this.dasDir = 0; };
        window.addEventListener('blur', this.onBlur);
        this.events.once('shutdown', () => {
            clearTimeout(this.awayTimer);
            document.removeEventListener('visibilitychange', this.onVis);
            window.removeEventListener('blur', this.onBlur);
            if (this.mode === 'multi') Net.handler = null; // 다음 화면이 준비되기 전에 온 메시지가 꺼진 화면을 건드리지 않게
        });

        this.fillQueue();
        this.countdown();
    }

    // ---------- 화면 ----------
    drawBoardFrame() {
        const g = this.add.graphics();
        const w = COLS * CELL, h = VIS * CELL;
        g.fillStyle(0x000000, 0.3).fillRoundedRect(BX - 10, BY - 6, w + 20, h + 20, 16);
        g.fillStyle(0x140e26, 0.88).fillRoundedRect(BX - 10, BY - 10, w + 20, h + 20, 16);
        g.lineStyle(1, 0xffffff, 0.06);
        for (let c = 1; c < COLS; c++) g.lineBetween(BX + c * CELL, BY, BX + c * CELL, BY + h);
        for (let r = 1; r < VIS; r++) g.lineBetween(BX, BY + r * CELL, BX + w, BY + r * CELL);
        this.frame = this.add.graphics();
        this.frame.lineStyle(4, 0xffb8e6, 0.95).strokeRoundedRect(BX - 10, BY - 10, w + 20, h + 20, 16);
        // 방해 블록 경고 막대
        this.meter = this.add.graphics().setDepth(5);
    }

    makeCells() {
        this.cellImgs = [];
        for (let r = 0; r < VIS; r++) {
            const row = [];
            for (let c = 0; c < COLS; c++) {
                row.push(this.add.image(BX + c * CELL + CELL / 2, BY + r * CELL + CELL / 2, 'blk1')
                    .setDisplaySize(CELL, CELL).setVisible(false));
            }
            this.cellImgs.push(row);
        }
        // 판 위를 톡 치면 회전
        const z = this.add.zone(BX + COLS * CELL / 2, BY + VIS * CELL / 2, COLS * CELL, VIS * CELL).setInteractive();
        z.on('pointerdown', () => this.press('cw'));
    }

    panel(x, y, w, h, title) {
        const g = this.add.graphics();
        g.fillStyle(0x140e26, 0.75).fillRoundedRect(x, y, w, h, 14);
        g.lineStyle(2, 0xc7a3ff, 0.8).strokeRoundedRect(x, y, w, h, 14);
        if (title) txt(this, x + w / 2, y + 22, title, 24, '#ffe9a8');
    }

    makePreview(cx, cy) {
        const imgs = [];
        for (let i = 0; i < 4; i++) imgs.push(this.add.image(cx, cy, 'blk1').setDisplaySize(20, 20).setVisible(false));
        return { imgs, cx, cy };
    }

    showPreview(pv, t, cs, alpha) {
        if (t < 0) { pv.imgs.forEach(i => i.setVisible(false)); return; }
        const cells = PIECES[t].cells;
        const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
        const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
        cells.forEach(([x, y], i) => {
            pv.imgs[i].setTexture('blk' + (t + 1)).setDisplaySize(cs, cs).setVisible(true).setAlpha(alpha == null ? 1 : alpha)
                .setPosition(pv.cx + (x - Math.min(...xs) - w / 2 + 0.5) * cs, pv.cy + (y - Math.min(...ys) - h / 2 + 0.5) * cs);
        });
    }

    makeSidePanels() {
        // 보관
        // 왼쪽: 보관 + 점수
        this.panel(14, 250, 124, 124, '보관');
        this.holdPv = this.makePreview(76, 322);
        this.panel(14, 392, 124, 200);
        this.scoreText = txt(this, 76, 440, '', 26, '#ffffff');
        this.linesText = txt(this, 76, 510, '', 24, '#ffd6f0');
        this.levelText = txt(this, 76, 555, '', 24, '#bfe6ff');
        this.comboText = txt(this, 76, 630, '', 28, '#ffe9a8').setDepth(10);
        // 오른쪽: 다음 블록
        this.panel(582, 250, 124, 330, '다음');
        this.nextPv = [this.makePreview(644, 330), this.makePreview(644, 425), this.makePreview(644, 515)];

        // 내 캐릭터
        const myIdx = this.mode === 'multi' ? this.mySlot() : 0;
        this.me = this.add.image(644, 670, 'girl' + myIdx).setScale(0.6);
        this.tweens.add({ targets: this.me, y: 660, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.myName = txt(this, 644, 745, this.mode === 'multi' ? (this.save.name || '나') : '혼자 연습', 22, '#ffffff');

        // 일시정지/나가기 버튼
        const pb = makeButton(this, 630, 40, 140, 56, this.mode === 'solo' ? '멈춤' : '나가기', 0x7a6a99, () => {
            if (this.mode === 'solo') { if (!this.over && this.playing) this.setPaused(!this.paused); }
            else this.confirmLeave();
        }, 26);
        pb.setDepth(30);
        makeSoundButton(this, 505, 40);
        this.msgText = txt(this, BX + COLS * CELL / 2, BY + VIS * CELL / 2 - 60, '', 64, '#ffffff', { strokeThickness: 10 }).setDepth(40);
    }

    makeTouchControls() {
        const mk = (x, y, r, label, action, color, size) => {
            const g = this.add.graphics().setDepth(15);
            const draw = (on) => {
                g.clear();
                g.fillStyle(color, on ? 0.75 : 0.42).fillCircle(x, y, r);
                g.lineStyle(3, 0xffffff, on ? 1 : 0.6).strokeCircle(x, y, r);
            };
            draw(false);
            txt(this, x, y, label, size || 30).setDepth(16);
            const z = this.add.zone(x, y, r * 2.2, r * 2.2).setInteractive().setDepth(17);
            let pid = null;
            z.on('pointerdown', (p) => { pid = p.id; draw(true); this.press(action); });
            const up = (p) => { if (pid !== null && (!p || p.id === pid)) { pid = null; draw(false); this.release(action); } };
            z.on('pointerup', up); z.on('pointerout', up);
            this.input.on('pointerup', up);
        };
        // 왼손
        const R = 58; // 보관 말고는 모두 같은 크기
        mk(80, 1080, R, '◀', 'left', 0x5aa8ff, 46);
        mk(225, 1080, R, '▶', 'right', 0x5aa8ff, 46);
        mk(152, 1205, R, '▼', 'soft', 0x5aa8ff, 46);
        // 오른손
        mk(495, 1080, R, '⟲', 'ccw', 0xff7eb6, 46);
        mk(640, 1080, R, '⟳', 'cw', 0xff7eb6, 46);
        mk(567, 1205, R, '⤓', 'hard', 0xffb648, 46);
        mk(676, 1222, 42, '보관', 'hold', 0x45c890, 22);
    }

    makeKeyboard() {
        // e.code(자판 위치)로 봐서 한글 입력 상태(ㅋ ㅌ ㅊ)에서도 됨
        const map = {
            ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'cw',
            KeyX: 'cw', KeyZ: 'ccw', ControlLeft: 'ccw', ControlRight: 'ccw', Space: 'hard',
            KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold', KeyP: 'pause', Escape: 'pause'
        };
        this.input.keyboard.addCapture('LEFT,RIGHT,UP,DOWN,SPACE');
        this.input.keyboard.on('keydown', (e) => {
            const a = map[e.code]; if (!a || e.repeat) return;
            if (a === 'pause') { if (this.mode === 'solo' && this.playing && !this.over) this.setPaused(!this.paused); return; }
            this.press(a);
        });
        this.input.keyboard.on('keyup', (e) => { const a = map[e.code]; if (a) this.release(a); });
    }

    // ---------- 조작 ----------
    canAct() { return this.playing && !this.paused && !this.over && this.cur; }

    press(a) {
        this.held.add(a);
        if (!this.canAct()) return;
        if (a === 'left' || a === 'right') {
            const d = a === 'left' ? -1 : 1;
            if (this.tryMove(d, 0)) Sfx.move();
            this.dasDir = d; this.dasTimer = 0;
        } else if (a === 'soft') {
            if (this.tryMove(0, 1)) { this.score += 1; this.fallTimer = 0; }
        } else if (a === 'cw') this.rotate(1);
        else if (a === 'ccw') this.rotate(-1);
        else if (a === 'hard') this.hardDrop();
        else if (a === 'hold') this.doHold();
    }

    release(a) {
        this.held.delete(a);
        if (a === 'left' || a === 'right') {
            if (this.held.has('left')) { this.dasDir = -1; this.dasTimer = 0; }
            else if (this.held.has('right')) { this.dasDir = 1; this.dasTimer = 0; }
            else this.dasDir = 0;
        }
    }

    // ---------- 블록 규칙 ----------
    fillQueue() {
        while (this.queue.length < 5) {
            if (!this.bag.length) {
                this.bag = [0, 1, 2, 3, 4, 5, 6];
                Phaser.Utils.Array.Shuffle(this.bag);
            }
            this.queue.push(this.bag.pop());
        }
    }

    makePiece(t) {
        const p = PIECES[t];
        return { t, size: p.size, cells: p.cells.map(c => c.slice()), x: Math.floor((COLS - p.size) / 2), y: HID - 1 };
    }

    collides(cells, x, y) {
        for (const [cx, cy] of cells) {
            const gx = x + cx, gy = y + cy;
            if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
            if (gy >= 0 && this.grid[gy][gx]) return true;
        }
        return false;
    }

    spawn(t) {
        if (t == null) { t = this.queue.shift(); this.fillQueue(); }
        const p = this.makePiece(t);
        if (this.collides(p.cells, p.x, p.y)) {
            p.y -= 1;
            if (this.collides(p.cells, p.x, p.y)) { this.cur = null; this.gameOver(); return; }
        }
        this.cur = p;
        this.fallTimer = 0; this.lockTimer = 0; this.lockResets = 0; this.lowestY = p.y;
        this.dirty = true;
    }

    grounded() { return this.collides(this.cur.cells, this.cur.x, this.cur.y + 1); }

    afterMove() {
        this.dirty = true;
        if (this.cur.y > this.lowestY) { this.lowestY = this.cur.y; this.lockResets = 0; this.lockTimer = 0; }
        else if (this.grounded() && this.lockResets < LOCK_RESETS) { this.lockResets++; this.lockTimer = 0; }
    }

    tryMove(dx, dy) {
        const c = this.cur;
        if (!c || this.collides(c.cells, c.x + dx, c.y + dy)) return false;
        c.x += dx; c.y += dy;
        this.afterMove();
        return true;
    }

    rotate(dir) {
        const c = this.cur;
        if (!c || c.size === 2) return;
        const n = c.size;
        const cells = c.cells.map(([x, y]) => dir > 0 ? [n - 1 - y, x] : [y, n - 1 - x]);
        for (const [kx, ky] of KICKS) {
            if (!this.collides(cells, c.x + kx, c.y + ky)) {
                c.cells = cells; c.x += kx; c.y += ky;
                Sfx.rotate();
                this.afterMove();
                return;
            }
        }
    }

    ghostY() {
        const c = this.cur;
        let y = c.y;
        while (!this.collides(c.cells, c.x, y + 1)) y++;
        return y;
    }

    hardDrop() {
        // 이미 바닥에 닿아 있으면 한 번 더 누른 것: 바로 고정
        if (this.grounded()) { this.lock(); return; }
        const y = this.ghostY();
        this.score += (y - this.cur.y) * 2;
        this.cur.y = y;
        // 바로 고정하지 않고, 바닥에서 잠깐 좌우·회전할 시간을 줌 (보통 고정 대기 시간과 같음)
        this.lowestY = y; this.lockResets = 0; this.lockTimer = 0; this.fallTimer = 0;
        this.dirty = true;
        Sfx.drop();
        // 떨어진 자리에서 반짝
        for (const [cx, cy] of this.cur.cells) {
            const vy = y + cy - HID;
            if (vy >= 0) this.burst.explode(3, BX + (this.cur.x + cx) * CELL + CELL / 2, BY + vy * CELL + CELL / 2);
        }
    }

    doHold() {
        if (this.holdUsed) return;
        const t = this.cur.t;
        if (this.hold < 0) { this.hold = t; this.spawn(); }
        else { const h = this.hold; this.hold = t; this.spawn(h); }
        this.holdUsed = true;
        Sfx.hold();
        this.dirty = true;
    }

    level() { return 1 + Math.floor(this.lines / 10); }
    gravityMs() { return Math.max(70, 800 * Math.pow(0.85, this.level() - 1)); }

    lock() {
        const c = this.cur;
        let allHidden = true;
        for (const [cx, cy] of c.cells) {
            const gy = c.y + cy;
            if (gy >= 0) this.grid[gy][c.x + cx] = c.t + 1;
            if (gy >= HID) allHidden = false;
        }
        this.cur = null;
        if (allHidden) { this.gameOver(); return; }

        // 꽉 찬 줄 지우기
        const full = [];
        for (let r = 0; r < ROWS; r++) if (this.grid[r].every(v => v)) full.push(r);
        const n = full.length;
        if (n) {
            for (const r of full) {
                for (let i = 0; i < 6; i++) this.burst.explode(2, BX + Math.random() * COLS * CELL, BY + (r - HID) * CELL + CELL / 2);
            }
            for (let i = full.length - 1; i >= 0; i--) this.grid.splice(full[i], 1);
            for (let i = 0; i < n; i++) this.grid.unshift(new Array(COLS).fill(0));
            this.combo++;
            Sfx.clear(n);
            const lv = this.level();
            this.score += SCORE[n] * lv + (this.combo > 1 ? 50 * (this.combo - 1) * lv : 0);
            this.lines += n;
            const words = ['', '1줄!', '2줄!', '3줄!!', '반짝반짝 4줄!!!'];
            this.pop(words[n] + (this.combo > 1 ? `  ${this.combo}연속` : ''), n === 4 ? '#ffe9a8' : '#ffffff');
            if (n === 4) this.cameras.main.shake(180, 0.006);

            // 공격: 먼저 받을 방해 블록을 상쇄하고 남은 만큼 보냄
            let atk = ATTACK[n] + (this.combo >= 3 ? 1 : 0);
            while (atk > 0 && this.pending.length) {
                const use = Math.min(atk, this.pending[0]);
                this.pending[0] -= use; atk -= use;
                if (this.pending[0] <= 0) this.pending.shift();
            }
            if (atk > 0 && this.mode === 'multi') {
                Net.send({ t: 'attack', n: atk });
                Sfx.attack();
                this.sendFx(atk);
            }
        } else {
            this.combo = 0;
            Sfx.lock();
            if (this.applyGarbage()) { this.gameOver(); return; }
        }
        this.holdUsed = false;
        this.spawn();
        this.sendBoard();
        this.dirty = true;
    }

    // 방해 블록 올리기. 맨 위로 밀려 넘치면 true
    applyGarbage() {
        let budget = 8, topOut = false;
        while (budget > 0 && this.pending.length) {
            const k = Math.min(budget, this.pending[0]);
            const hole = Math.floor(Math.random() * COLS);
            for (let i = 0; i < k; i++) {
                if (this.grid[0].some(v => v)) topOut = true;
                this.grid.shift();
                const row = new Array(COLS).fill(8); row[hole] = 0;
                this.grid.push(row);
            }
            this.pending[0] -= k; budget -= k;
            if (this.pending[0] <= 0) this.pending.shift();
            this.cameras.main.shake(120, 0.004);
            Sfx.rise();
        }
        return topOut;
    }

    pop(s, color) {
        const t = txt(this, BX + COLS * CELL / 2, BY + 250, s, 44, color, { strokeThickness: 8, wordWrap: { width: 460 } }).setDepth(30);
        this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
    }

    // ---------- 진행 ----------
    countdown() {
        const steps = ['3', '2', '1', '시작!'];
        let i = 0;
        const show = () => {
            if (this.resultShown) return; // 카운트다운 중에 상대가 나가서 이미 끝난 경우
            this.msgText.setText(steps[i]).setScale(1.4).setAlpha(1);
            if (i < steps.length - 1) Sfx.count(); else { Sfx.go(); Sfx.playMusic(this.mode === 'multi' ? 156 : 140); }
            this.tweens.add({ targets: this.msgText, scale: 1, duration: 300, ease: 'Back.easeOut' });
            i++;
            if (i < steps.length) this.time.delayedCall(600, show);
            else this.time.delayedCall(500, () => {
                if (this.resultShown) return;
                this.msgText.setText('');
                this.playing = true;
                this.spawn();
                this.sendBoard();
            });
        };
        show();
    }

    setPaused(v) {
        if (v === this.paused) return;
        this.paused = v;
        Sfx.pauseMusic(v);
        if (v) Sfx.pause(); else Sfx.resume();
        if (v) {
            this.pauseLayer = this.add.container(0, 0).setDepth(50);
            const bg = this.add.rectangle(CX, CY, W, H, 0x000000, 0.6).setInteractive();
            this.pauseLayer.add([bg, txt(this, CX, 480, '잠깐 멈춤', 64, '#ffe9a8'),
                makeButton(this, CX, 620, 340, 90, '계속하기', 0xff7eb6, () => this.setPaused(false), 34),
                makeButton(this, CX, 740, 340, 90, '메뉴로', 0x7a6a99, () => this.scene.start('Menu'), 34)]);
        } else if (this.pauseLayer) {
            this.pauseLayer.destroy(); this.pauseLayer = null;
        }
    }

    gameOver() {
        if (this.over) return;
        this.over = true; this.playing = false; this.cur = null; this.dirty = true;
        // 판을 회색으로
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (this.grid[r][c]) this.grid[r][c] = 8;
        this.render();
        this.me.setTint(0x888888);
        Sfx.stopMusic();
        Sfx.lose();
        if (this.mode === 'solo') {
            const best = Math.max(this.save.best, this.score);
            const isNew = this.score > this.save.best;
            this.save.best = best; writeSave(this.save);
            const layer = this.add.container(0, 0).setDepth(50);
            layer.add([
                this.add.rectangle(CX, CY, W, H, 0x000000, 0.55).setInteractive(),
                txt(this, CX, 440, '끝!', 80, '#ffe9a8'),
                txt(this, CX, 540, `점수 ${this.score}  ·  ${this.lines}줄`, 36),
                txt(this, CX, 595, isNew ? '★ 새 최고 점수! ★' : `최고 점수 ${best}`, 28, isNew ? '#ffe9a8' : '#ffd6f0'),
                makeButton(this, CX, 710, 340, 90, '다시 하기', 0xff7eb6, () => this.scene.restart({ mode: 'solo' }), 34),
                makeButton(this, CX, 830, 340, 90, '메뉴로', 0x7a6a99, () => this.scene.start('Menu'), 34)
            ]);
        } else {
            Net.send({ t: 'dead' });
            this.sendBoard();
            this.msgText.setText('탈락...\n관전 중').setFontSize(48);
        }
    }

    update(time, delta) {
        if (this.canAct()) {
            // 꾹 누르고 있으면 계속 이동
            if (this.dasDir) {
                this.dasTimer += delta;
                while (this.dasTimer >= DAS + ARR && this.cur) {
                    this.dasTimer -= ARR;
                    if (!this.tryMove(this.dasDir, 0)) break;
                }
            }
            const soft = this.held.has('soft');
            const interval = soft ? Math.min(40, this.gravityMs()) : this.gravityMs();
            this.fallTimer += delta;
            while (this.fallTimer >= interval && this.cur) {
                this.fallTimer -= interval;
                if (this.tryMove(0, 1)) { if (soft) this.score += 1; }
                else { this.fallTimer = 0; break; }
            }
            if (this.cur && this.grounded()) {
                this.lockTimer += delta;
                if (this.lockTimer >= LOCK_MS) this.lock();
            } else this.lockTimer = 0;
        }
        if (this.dirty) this.render();
    }

    render() {
        this.dirty = false;
        const show = [];
        for (let r = 0; r < VIS; r++) show.push(this.grid[r + HID].map(v => [v, 1]));
        const c = this.cur;
        if (c) {
            const gy = this.ghostY();
            for (const [cx, cy] of c.cells) {
                const vy = gy + cy - HID;
                if (vy >= 0 && !show[vy][c.x + cx][0]) show[vy][c.x + cx] = [c.t + 1, 0.28];
            }
            for (const [cx, cy] of c.cells) {
                const vy = c.y + cy - HID;
                if (vy >= 0) show[vy][c.x + cx] = [c.t + 1, 1];
            }
        }
        for (let r = 0; r < VIS; r++) for (let col = 0; col < COLS; col++) {
            const [v, a] = show[r][col];
            const img = this.cellImgs[r][col];
            if (!v) { img.setVisible(false); continue; }
            const key = v === 8 ? 'curse' : 'blk' + v;
            if (img.texture.key !== key) img.setTexture(key); // 블록 그림은 모두 60x60이라 크기는 그대로 유지됨
            img.setAlpha(a).setVisible(true);
        }
        this.showPreview(this.holdPv, this.hold, 26, this.holdUsed ? 0.4 : 1);
        this.nextPv.forEach((pv, i) => this.showPreview(pv, this.queue[i], i ? 22 : 26));
        this.scoreText.setText(`점수\n${this.score}`);
        this.linesText.setText(`줄 ${this.lines}`);
        this.levelText.setText(`단계 ${this.level()}`);
        this.comboText.setText(this.combo > 1 ? `${this.combo}연속!` : '');

        // 받을 방해 블록 막대
        const total = this.pending.reduce((a, b) => a + b, 0);
        this.meter.clear();
        if (total > 0) {
            const h = Math.min(total, VIS) * CELL;
            this.meter.fillStyle(0xff4f6d, 0.95).fillRoundedRect(BX - 20, BY + VIS * CELL - h, 8, h, 4);
        }
    }

    // ---------- 같이 하기 ----------
    mySlot() {
        const me = this.players.find(p => p.id === Net.me);
        return me ? me.slot : 0;
    }

    setupMulti() {
        this.minis = {};
        const others = this.players.filter(p => p.id !== Net.me);
        const MC = 7;
        others.forEach((p, i) => {
            const x = 205 + i * 120, y = 100;
            const g = this.add.graphics();
            g.fillStyle(0x140e26, 0.85).fillRoundedRect(x - 4, y - 4, COLS * MC + 8, VIS * MC + 8, 6);
            g.lineStyle(2, AVATAR_HEX[p.slot], 1).strokeRoundedRect(x - 4, y - 4, COLS * MC + 8, VIS * MC + 8, 6);
            const board = this.add.graphics();
            txt(this, x + COLS * MC / 2, y - 18, p.name, 20, '#ffffff', { strokeThickness: 4 });
            const ko = txt(this, x + COLS * MC / 2, y + VIS * MC / 2, '', 26, '#ff8fa0').setDepth(5);
            this.minis[p.id] = { x, y, MC, board, ko, name: p.name };
        });

        Net.handler = (m) => {
            if (m.t === 'board') this.drawMini(m.id, m.b);
            else if (m.t === 'garbage') {
                this.pending.push(Math.max(1, Math.min(10, m.n | 0)));
                this.dirty = true;
                this.pop(`${m.from}의 방해 ${m.n}줄!`, '#ff8fa0');
                Sfx.warn();
                this.frame.setAlpha(0.3);
                this.tweens.add({ targets: this.frame, alpha: 1, duration: 400 });
            } else if (m.t === 'out') {
                const mi = this.minis[m.id];
                if (mi) { mi.ko.setText('탈락'); mi.board.setAlpha(0.35); }
            } else if (m.t === 'end') this.showResult(m);
            // 결과 화면을 보는 중에 방장이 다시 시작하면 바로 새 판으로
            else if (m.t === 'start') this.scene.start('Game', { mode: 'multi', players: m.players });
            else if (m.t === 'closed') {
                this.playing = false; this.over = true;
                this.showResult({ closed: true });
            }
        };
    }

    drawMini(id, b) {
        const mi = this.minis[id];
        if (!mi || typeof b !== 'string' || b === mi.last) return;
        mi.last = b;
        const g = mi.board;
        g.clear();
        for (let i = 0; i < Math.min(b.length, VIS * COLS); i++) {
            const v = b.charCodeAt(i) - 48;
            if (v <= 0 || v > 8) continue;
            const col = i % COLS, row = Math.floor(i / COLS);
            g.fillStyle(MINI_COLORS[v], 1).fillRect(mi.x + col * mi.MC, mi.y + row * mi.MC, mi.MC - 1, mi.MC - 1);
        }
    }

    sendBoard() {
        if (this.mode !== 'multi') return;
        let s = '';
        for (let r = HID; r < ROWS; r++) s += this.grid[r].join('');
        Net.send({ t: 'board', b: s });
    }

    sendFx(n) {
        const t = txt(this, BX + COLS * CELL / 2, BY + 320, `공격 ${n}줄!`, 38, '#bfe6ff').setDepth(30);
        this.tweens.add({ targets: t, x: CX, y: 160, alpha: 0, scale: 0.6, duration: 700, ease: 'Cubic.easeIn', onComplete: () => t.destroy() });
    }

    confirmLeave() {
        if (this.leaveLayer) return;
        const layer = this.add.container(0, 0).setDepth(60);
        this.leaveLayer = layer;
        layer.add([
            this.add.rectangle(CX, CY, W, H, 0x000000, 0.55).setInteractive(),
            txt(this, CX, 520, '정말 나갈까요?', 52),
            makeButton(this, 230, 660, 240, 90, '나가기', 0x7a6a99, () => this.scene.start('Menu'), 34),
            makeButton(this, 490, 660, 240, 90, '계속하기', 0xff7eb6, () => { layer.destroy(); this.leaveLayer = null; }, 34)
        ]);
    }

    showResult(m) {
        this.playing = false;
        if (this.resultShown) return;
        this.resultShown = true;
        Sfx.stopMusic();
        if (m.winner && m.winner === Net.me) Sfx.win();
        else if (!this.over) Sfx.lose();
        this.msgText.setText('');
        const layer = this.add.container(0, 0).setDepth(55);
        let title, sub = '';
        if (m.closed) { title = '연결이 끊겼어요'; }
        else if (m.winner && m.winner === Net.me) { title = '우승!'; sub = '최고의 마법소녀예요!'; }
        else if (m.winner) {
            const w = this.players.find(p => p.id === m.winner);
            title = `${w ? w.name : '누군가'} 우승!`; sub = '다음엔 이길 수 있어요!';
        } else title = '게임 끝!';
        layer.add([
            this.add.rectangle(CX, CY, W, H, 0x000000, 0.55).setInteractive(),
            txt(this, CX, 460, title, 60, '#ffe9a8', { wordWrap: { width: 660 } }),
            txt(this, CX, 560, sub + `\n(점수 ${this.score})`, 30)
        ]);
        if (m.closed) layer.add(makeButton(this, CX, 700, 340, 90, '메뉴로', 0x7a6a99, () => this.scene.start('Menu'), 34));
        else {
            layer.add(makeButton(this, CX, 700, 340, 90, '대기실로', 0xff7eb6, () => this.scene.start('Lobby'), 34));
            layer.add(makeButton(this, CX, 820, 340, 90, '메뉴로', 0x7a6a99, () => this.scene.start('Menu'), 34));
        }
        if (m.winner === Net.me) this.burst.explode(60, CX, 460);
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: W,
    height: H,
    backgroundColor: '#241a3d',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true },
    fps: { target: 60 },
    input: { activePointers: 4 },
    disableContextMenu: true,
    scene: [MenuScene, LobbyScene, GameScene]
};

const game = new Phaser.Game(config);
