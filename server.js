// 같이 하기 서버 (Cloudflare Worker + Durable Object)
// - /ws?room=코드&name=이름  → 방 하나 = Durable Object 하나
// - 나머지 주소는 public 폴더의 게임 파일을 그대로 보여 줌
// - WebSocket Hibernation: 조용할 때는 서버가 잠들어서 무료 플랜으로 충분함
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 4;
// 반칙 막기: 1초에 메시지 20개 넘으면 연결 끊음, 공격은 5초에 20줄까지만
// (정상 플레이는 1초에 몇 개, 5초에 많아야 10줄 정도)
const MAX_MSGS_PER_SEC = 20, MAX_ATTACK_LINES = 20, ATTACK_WINDOW_MS = 5000;

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname === '/ws') {
            const room = (url.searchParams.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
            if (!room) return new Response('방 코드가 없어요', { status: 400 });
            const stub = env.ROOMS.get(env.ROOMS.idFromName(room));
            return stub.fetch(request);
        }
        return env.ASSETS.fetch(request);
    }
};

export class Room extends DurableObject {
    constructor(ctx, env) {
        super(ctx, env);
        // shortcut: 서버가 잠들면 기록이 초기화됨, 조용할 때만 잠들어서 괜찮음
        this.rate = new WeakMap();
        // ping에는 서버를 깨우지 않고 자동으로 답함
        this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
    }

    // 지금 방에 있는 사람들 (나가는 중인 소켓은 제외)
    sockets(except) {
        return this.ctx.getWebSockets().filter(ws => ws !== except && ws.readyState === 1 && ws.deserializeAttachment());
    }

    info(ws) { return ws.deserializeAttachment(); }
    setInfo(ws, v) { ws.serializeAttachment(v); }

    send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (e) { } }
    broadcast(obj, except) { const s = JSON.stringify(obj); for (const ws of this.sockets(except)) { try { ws.send(s); } catch (e) { } } }

    playersOf(list) {
        return list.map(ws => this.info(ws)).sort((a, b) => a.joined - b.joined)
            .map(p => ({ id: p.id, name: p.name, slot: p.slot }));
    }

    sendLobby(except) {
        const list = this.sockets(except);
        const infos = list.map(ws => this.info(ws)).sort((a, b) => a.joined - b.joined);
        const host = infos.length ? infos[0].id : null;
        const playing = infos.some(p => p.inGame);
        const players = this.playersOf(list);
        for (const ws of list) this.send(ws, { t: 'lobby', you: this.info(ws).id, host, playing, players });
    }

    async fetch(request) {
        if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
        const url = new URL(request.url);
        const name = (url.searchParams.get('name') || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 8) || '마법소녀';
        const { 0: client, 1: server } = new WebSocketPair();
        this.ctx.acceptWebSocket(server);

        const list = this.sockets(server);
        const reject = (msg) => {
            this.send(server, { t: 'error', msg });
            server.close(1000, 'rejected');
            return new Response(null, { status: 101, webSocket: client });
        };
        if (list.length >= MAX_PLAYERS) return reject('방이 꽉 찼어요 (최대 4명)');
        if (list.some(ws => this.info(ws).inGame)) return reject('이 방은 지금 게임 중이에요. 잠시 후 다시 들어와 주세요');

        const used = new Set(list.map(ws => this.info(ws).slot));
        let slot = 0; while (used.has(slot)) slot++;
        this.setInfo(server, { id: crypto.randomUUID().slice(0, 8), name, slot, joined: Date.now(), inGame: false, alive: false });
        this.sendLobby();
        return new Response(null, { status: 101, webSocket: client });
    }

    async webSocketMessage(ws, raw) {
        const now = Date.now();
        let r = this.rate.get(ws);
        if (!r) { r = { sec: now, msgs: 0, win: now, lines: 0 }; this.rate.set(ws, r); }
        if (now - r.sec >= 1000) { r.sec = now; r.msgs = 0; }
        if (++r.msgs > MAX_MSGS_PER_SEC) { try { ws.close(1008, 'too many messages'); } catch (e) { } return; }
        let m; try { m = JSON.parse(raw); } catch (e) { return; }
        if (!m || typeof m !== 'object') return;
        const me = this.info(ws);
        if (!me) return;
        const list = this.sockets();

        if (m.t === 'start') {
            const infos = list.map(w => this.info(w)).sort((a, b) => a.joined - b.joined);
            if (!infos.length || infos[0].id !== me.id || infos.some(p => p.inGame)) return;
            for (const w of list) this.setInfo(w, Object.assign(this.info(w), { inGame: true, alive: true, multi: list.length > 1 }));
            this.broadcast({ t: 'start', players: this.playersOf(list) });
            this.sendLobby();
        } else if (m.t === 'board') {
            if (typeof m.b !== 'string') return;
            this.broadcast({ t: 'board', id: me.id, b: m.b.slice(0, 200) }, ws);
        } else if (m.t === 'attack') {
            if (!me.inGame || !me.alive) return;
            const n = Math.max(1, Math.min(5, m.n | 0));
            // 정상 공격은 최대 5줄 (4줄 + 연속 보너스 1)
            // 살아있는 상대 중 무작위 한 명에게 방해 블록
            const targets = list.filter(w => w !== ws && this.info(w).inGame && this.info(w).alive);
            if (!targets.length) return;
            if (now - r.win >= ATTACK_WINDOW_MS) { r.win = now; r.lines = 0; }
            if (r.lines + n > MAX_ATTACK_LINES) return; // 너무 많이 보내면 무시
            r.lines += n;
            const target = targets[Math.floor(Math.random() * targets.length)];
            this.send(target, { t: 'garbage', n, from: me.name });
            this.broadcast({ t: 'attacked', from: me.id, to: this.info(target).id, n });
        } else if (m.t === 'dead') {
            if (!me.inGame || !me.alive) return;
            me.alive = false;
            this.setInfo(ws, me);
            this.broadcast({ t: 'out', id: me.id });
            this.checkEnd();
        }
    }

    checkEnd(except) {
        const list = this.sockets(except);
        const inGame = list.filter(w => this.info(w).inGame);
        if (!inGame.length) return;
        const alive = inGame.filter(w => this.info(w).alive);
        // 여럿이 시작했으면 한 명 남을 때 끝 (다른 사람이 나가서 혼자 남은 경우 포함)
        const multi = inGame.some(w => this.info(w).multi);
        const over = multi ? alive.length <= 1 : alive.length === 0;
        if (!over) return;
        const winner = alive.length === 1 ? this.info(alive[0]).id : null;
        for (const w of inGame) this.setInfo(w, Object.assign(this.info(w), { inGame: false, alive: false }));
        this.broadcast({ t: 'end', winner }, except);
        this.sendLobby(except);
    }

    async webSocketClose(ws, code) {
        try { ws.close(1000, 'bye'); } catch (e) { }
        const me = this.info(ws);
        if (!me) return; // 꽉 차서 거절된 사람
        if (me.inGame && me.alive) this.broadcast({ t: 'out', id: me.id }, ws);
        this.checkEnd(ws);
        this.sendLobby(ws);
    }

    async webSocketError(ws) { await this.webSocketClose(ws, 1011); }
}
