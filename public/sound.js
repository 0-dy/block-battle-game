// ---------- 소리: 음원 파일 없이 브라우저가 직접 만들어 내는 효과음·배경음악 ----------
const Sfx = (() => {
    const MUTE_KEY = 'block_battle_sound_v1';
    let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
    const VOL_KEY = 'block_battle_volume_v1';
    let muted = false;
    let volume = 0.8; // 0~1, 기본 80% (= 처음 넣었던 소리 크기와 거의 같음)
    try {
        muted = localStorage.getItem(MUTE_KEY) === 'off';
        const v = parseFloat(localStorage.getItem(VOL_KEY));
        if (!isNaN(v)) volume = Math.min(1, Math.max(0, v));
    } catch (e) { /* 무시 */ }
    // 귀에 자연스럽게 들리도록 제곱으로 키움
    const level = () => (muted ? 0 : 0.9 * volume * volume);

    const lastPlayed = {};
    // 같은 소리가 너무 자주 겹치면 시끄러우니 최소 간격(ms)을 둠
    function throttle(name, ms) {
        const now = performance.now();
        if (lastPlayed[name] && now - lastPlayed[name] < ms) return false;
        lastPlayed[name] = now;
        return true;
    }

    // 브라우저는 사용자가 화면을 한 번 눌러야 소리를 낼 수 있게 해 줌
    function unlock() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            ctx = new AC();
            master = ctx.createGain();
            master.gain.value = level();
            master.connect(ctx.destination);
            sfxBus = ctx.createGain();
            sfxBus.gain.value = 0.9;
            sfxBus.connect(master);
            musicBus = ctx.createGain();
            musicBus.gain.value = 0;
            musicBus.connect(master);
            noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = noiseBuf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
        if (music.wanted && !music.timer) {
            musicBus.gain.value = music.paused ? 0 : 0.5;
            startScheduler();
        }
    }
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
    document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend(); else ctx.resume();
    });

    const ready = () => ctx && ctx.state === 'running' && level() > 0;
    const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

    // 기본 음 하나: 파형, 높이(시작→끝), 길이, 크기
    function tone({ type = 'square', f, f2, dur = 0.12, vol = 0.2, at = 0, bus = sfxBus }) {
        const t = ctx.currentTime + at;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + dur + 0.02);
    }

    // 쉬익·쾅 같은 잡음 소리
    function noise({ dur = 0.2, vol = 0.3, filter = 'lowpass', f = 1200, f2, at = 0 }) {
        const t = ctx.currentTime + at;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const bq = ctx.createBiquadFilter();
        bq.type = filter;
        bq.frequency.setValueAtTime(f, t);
        if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(bq).connect(g).connect(sfxBus);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.02);
    }

    const api = {
        get muted() { return muted; },
        toggleMute() {
            muted = !muted;
            try { localStorage.setItem(MUTE_KEY, muted ? 'off' : 'on'); } catch (e) { /* 무시 */ }
            unlock();
            if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.02);
            return muted;
        },
        get volume() { return volume; },
        setVolume(v) {
            volume = Math.min(1, Math.max(0, v));
            if (muted && volume > 0) {
                muted = false;
                try { localStorage.setItem(MUTE_KEY, 'on'); } catch (e) { /* 무시 */ }
            }
            try { localStorage.setItem(VOL_KEY, String(volume)); } catch (e) { /* 무시 */ }
            unlock();
            if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.02);
        },
        click() { if (ready()) tone({ type: 'triangle', f: 660, f2: 990, dur: 0.06, vol: 0.12 }); },
        move() { if (ready() && throttle('move', 40)) tone({ type: 'triangle', f: 520, dur: 0.03, vol: 0.06 }); },
        rotate() { if (ready() && throttle('rot', 40)) tone({ type: 'sine', f: 880, f2: 1320, dur: 0.06, vol: 0.08 }); },
        hold() {
            if (!ready()) return;
            tone({ type: 'sine', f: 660, dur: 0.06, vol: 0.09 });
            tone({ type: 'sine', f: 990, dur: 0.08, vol: 0.09, at: 0.05 });
        },
        lock() { if (ready() && throttle('lock', 50)) tone({ type: 'triangle', f: 330, f2: 220, dur: 0.07, vol: 0.12 }); },
        drop() {
            if (!ready()) return;
            tone({ type: 'sine', f: 180, f2: 60, dur: 0.14, vol: 0.25 });
            noise({ dur: 0.08, vol: 0.12, f: 1500 });
        },
        // 지운 줄 수만큼 반짝 음이 올라감. 4줄은 화려하게
        clear(n) {
            if (!ready()) return;
            const notes = [784, 988, 1175, 1568, 1976, 2349];
            const k = n >= 4 ? 6 : n + 1;
            for (let i = 0; i < k; i++) tone({ type: 'square', f: notes[i], dur: 0.1, vol: 0.07, at: i * 0.05 });
            if (n >= 4) [523, 659, 784].forEach(f => tone({ type: 'triangle', f, dur: 0.5, vol: 0.09, at: 0.3 }));
        },
        attack() {
            if (!ready()) return;
            noise({ dur: 0.3, vol: 0.14, filter: 'bandpass', f: 800, f2: 4000 });
            tone({ type: 'sawtooth', f: 440, f2: 1760, dur: 0.25, vol: 0.05 });
        },
        warn() {
            if (!ready() || !throttle('warn', 300)) return;
            tone({ type: 'sawtooth', f: 330, f2: 220, dur: 0.2, vol: 0.1 });
            tone({ type: 'sawtooth', f: 330, f2: 220, dur: 0.2, vol: 0.1, at: 0.22 });
        },
        rise() {
            if (!ready()) return;
            tone({ type: 'sawtooth', f: 90, f2: 140, dur: 0.25, vol: 0.14 });
            noise({ dur: 0.2, vol: 0.12, f: 400 });
        },
        count() { if (ready()) tone({ type: 'square', f: 659, dur: 0.12, vol: 0.09 }); },
        go() { if (ready()) tone({ type: 'square', f: 1319, dur: 0.3, vol: 0.1 }); },
        pause() {
            if (!ready()) return;
            tone({ type: 'square', f: 784, dur: 0.09, vol: 0.12 });
            tone({ type: 'square', f: 523, dur: 0.16, vol: 0.12, at: 0.09 });
        },
        resume() {
            if (!ready()) return;
            tone({ type: 'square', f: 523, dur: 0.09, vol: 0.12 });
            tone({ type: 'square', f: 784, dur: 0.16, vol: 0.12, at: 0.09 });
        },
        win() {
            if (!ready()) return;
            [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
                tone({ type: 'square', f, dur: i === 5 ? 0.5 : 0.13, vol: 0.1, at: i * 0.12 }));
            [262, 330, 392].forEach(f => tone({ type: 'triangle', f, dur: 0.8, vol: 0.08, at: 0.6 }));
        },
        lose() {
            if (!ready()) return;
            [392, 370, 349, 262].forEach((f, i) => tone({ type: 'triangle', f, dur: i === 3 ? 0.7 : 0.25, vol: 0.14, at: i * 0.28 }));
        }
    };

    // ---------- 배경음악: 8마디 짧은 곡을 계속 반복 ----------
    const _ = null;
    const MELODY = [
        77, _, 81, 84, 81, _, 79, 77,   79, 81, 79, _, 74, _, _, _,
        76, _, 79, 82, 79, _, 77, 76,   77, 79, 77, _, 72, _, _, _,
        74, 77, 81, _, 79, 77, 76, 77,  79, _, 84, _, 82, 81, 79, _,
        81, 79, 77, _, 76, 74, 76, 79,  77, _, _, _, 72, _, 77, _
    ];
    const ROOTS = [41, 38, 46, 48, 41, 38, 46, 48]; // F Dm Bb C 반복
    const music = { wanted: false, paused: false, timer: null, step: 0, next: 0, tempo: 140 };

    function scheduleStep(i, t) {
        const at = t - ctx.currentTime;
        const n = MELODY[i % 64];
        const stepDur = 60 / music.tempo / 2;
        if (n !== null) tone({ type: 'square', f: freq(n), dur: stepDur * 0.9, vol: 0.09, at, bus: musicBus });
        if (i % 2 === 0) {
            const root = ROOTS[Math.floor((i % 64) / 8)];
            tone({ type: 'triangle', f: freq(i % 4 === 0 ? root : root + 7), dur: stepDur * 1.8, vol: 0.22, at, bus: musicBus });
        }
        if (i % 4 === 2) noise({ dur: 0.04, vol: 0.05, filter: 'highpass', f: 6000, at });
    }

    function startScheduler() {
        if (!ctx || music.timer) return;
        music.next = ctx.currentTime + 0.1;
        music.timer = setInterval(() => {
            if (!ctx || ctx.state !== 'running') return;
            if (music.paused || level() === 0) { music.next = ctx.currentTime + 0.1; return; }
            while (music.next < ctx.currentTime + 0.25) {
                scheduleStep(music.step++, music.next);
                music.next += 60 / music.tempo / 2;
            }
        }, 60);
    }

    api.playMusic = (tempo = 140) => {
        music.wanted = true;
        music.paused = false;
        if (music.tempo !== tempo) { music.tempo = tempo; music.step = 0; }
        if (ctx) {
            musicBus.gain.setTargetAtTime(0.5, ctx.currentTime, 0.1);
            startScheduler();
        }
    };
    api.pauseMusic = (on) => {
        music.paused = on;
        if (ctx) musicBus.gain.setTargetAtTime(on ? 0 : 0.5, ctx.currentTime, 0.05);
    };
    api.stopMusic = () => {
        music.wanted = false;
        music.step = 0;
        if (music.timer) { clearInterval(music.timer); music.timer = null; }
        if (ctx) musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    };

    return api;
})();
