// 그림은 전부 코드로 그린 SVG. preload에서 data URI로 불러옴.

// 블록 7종: 각자 고유한 색과 마법 무늬(별, 하트, 달 ...)
const PIECES = [
    { key: 'wand',   name: '요술봉',   color: '#ff8fc8', dark: '#c9558f', mark: 'star',    size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    { key: 'box',    name: '보석함',   color: '#7cc6ff', dark: '#3f86c4', mark: 'diamond', size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { key: 'crown',  name: '왕관',     color: '#ffd45e', dark: '#c99a1f', mark: 'crown',   size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    { key: 'ribbonA', name: '리본',    color: '#7fe3b8', dark: '#3ea97c', mark: 'heart',   size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { key: 'ribbonB', name: '나비',    color: '#c7a3ff', dark: '#8a62d1', mark: 'moon',    size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
    { key: 'cloudA', name: '구름',     color: '#ffb48a', dark: '#cf7a4b', mark: 'sparkle', size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { key: 'cloudB', name: '꽃잎',     color: '#ff7b8f', dark: '#c4435a', mark: 'clover',  size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }
];
// 방해 블록 색
const CURSE = { color: '#8d84a6', dark: '#5b5370' };

// 플레이어 4명 캐릭터 (치비 마법소녀). 4명 모두 머리 모양·소품·표정이 다름
//  0 분홍: 양갈래 + 별 지팡이 / 1 파랑: 긴 생머리 + 달 지팡이 / 2 초록: 단발 + 꽃 / 3 노랑: 옆으로 묶은 머리 + 하트 (윙크)
const AVATARS = [
    { style: 'twin',  hair: '#ff9ccf', hairDark: '#d96aa8', eye: '#ff4f9a', main: '#ff7eb6', light: '#fff0f7', accent: '#ffd45e' },
    { style: 'long',  hair: '#9fd6ff', hairDark: '#5a92d6', eye: '#3a6fe0', main: '#5aa8ff', light: '#eef6ff', accent: '#ffe9a8' },
    { style: 'bob',   hair: '#9af0c8', hairDark: '#4cb88a', eye: '#1fa36a', main: '#45c890', light: '#effff7', accent: '#ff9ccf' },
    { style: 'side',  hair: '#ffe08a', hairDark: '#d6a83a', eye: '#e07a00', main: '#ffb648', light: '#fff8ea', accent: '#ff7b8f' }
];
const AVATAR_HEX = [0xff7eb6, 0x5aa8ff, 0x45c890, 0xffb648];

function starPath(cx, cy, r1, r2, n) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
        const r = i % 2 ? r2 : r1;
        const a = -Math.PI / 2 + i * Math.PI / n;
        d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1);
    }
    return d + 'Z';
}

const MARKS = {
    star: `<path d="${starPath(30, 31, 12, 5.5, 5)}"/>`,
    diamond: `<path d="M30 17 L41 30 L30 43 L19 30 Z"/><path d="M19 30 L41 30" stroke="#fff" stroke-width="0"/>`,
    crown: `<path d="M18 40 L18 24 L24 31 L30 20 L36 31 L42 24 L42 40 Z"/>`,
    heart: `<path d="M30 43 C15 33 16 20 24 20 C28 20 30 24 30 24 C30 24 32 20 36 20 C44 20 45 33 30 43 Z"/>`,
    moon: `<path d="M33 17 A13 13 0 1 0 43 37 A10 10 0 1 1 33 17 Z"/>`,
    sparkle: `<path d="M30 15 Q32 28 45 30 Q32 32 30 45 Q28 32 15 30 Q28 28 30 15 Z"/>`,
    clover: `<circle cx="30" cy="23" r="6"/><circle cx="23" cy="31" r="6"/><circle cx="37" cy="31" r="6"/><circle cx="30" cy="38" r="5"/>`
};

function blockSvg(color, dark, mark) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="60" height="60">
  <rect x="2" y="3" width="56" height="55" rx="13" fill="${dark}"/>
  <rect x="2" y="2" width="56" height="51" rx="13" fill="${color}"/>
  <rect x="9" y="7" width="26" height="9" rx="4.5" fill="#fff" opacity=".5"/>
  <circle cx="47" cy="11" r="3" fill="#fff" opacity=".6"/>
  <g fill="#fff" opacity=".88">${MARKS[mark] || ''}</g>
</svg>`;
}

function curseSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="60" height="60">
  <rect x="2" y="3" width="56" height="55" rx="10" fill="${CURSE.dark}"/>
  <rect x="2" y="2" width="56" height="51" rx="10" fill="${CURSE.color}"/>
  <path d="M14 14 L24 26 L18 32 L28 44" fill="none" stroke="${CURSE.dark}" stroke-width="3" stroke-linecap="round"/>
  <path d="M40 12 L36 22 L44 28" fill="none" stroke="${CURSE.dark}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="42" cy="42" r="4" fill="${CURSE.dark}"/>
</svg>`;
}

function chibiGirlSvg(c) {
    const st = c.style;
    // 뒤쪽 머리
    const back = {
        twin: `<path d="M19 24 Q3 40 9 70 Q14 60 21 44 Z M61 24 Q77 40 71 70 Q66 60 59 44 Z" fill="${c.hair}"/>
               <path d="M12 50 Q11 60 12 66 M68 50 Q69 60 68 66" stroke="${c.hairDark}" stroke-width="1.5" fill="none" opacity=".6"/>`,
        long: `<path d="M19 30 Q14 62 21 78 L59 78 Q66 62 61 30 Z" fill="${c.hairDark}"/>`,
        bob:  `<path d="M18 32 Q17 52 25 53 L55 53 Q63 52 62 32 Z" fill="${c.hairDark}"/>`,
        side: `<path d="M58 20 Q80 24 73 58 Q69 46 60 34 Z" fill="${c.hair}"/>
               <path d="M66 32 Q72 42 71 52" stroke="${c.hairDark}" stroke-width="1.5" fill="none" opacity=".6"/>`
    }[st];
    // 앞머리
    const bangs = st === 'bob'
        ? `M20 31 Q21 12 40 11 Q59 12 60 31 L55 26 L49 29 L44 26 L40 29 L36 26 L31 29 L25 26 Z`
        : `M21 33 Q22 13 40 12 Q58 13 59 33 Q55 24 48 25 Q45 19 40 25 Q35 19 32 25 Q25 24 21 33 Z`;
    const locks = st === 'long' || st === 'bob'
        ? `<path d="M21 30 Q18 46 23 54 L26 33 Z M59 30 Q62 46 57 54 L54 33 Z" fill="${c.hair}"/>` : '';
    // 머리 장식
    const deco = {
        twin: `<path d="M13 20 L19 24 L13 28 Z M25 20 L19 24 L25 28 Z M55 20 L61 24 L55 28 Z M67 20 L61 24 L67 28 Z" fill="${c.main}"/>
               <circle cx="19" cy="24" r="2.2" fill="${c.accent}"/><circle cx="61" cy="24" r="2.2" fill="${c.accent}"/>`,
        long: `<path d="M57 12 A7 7 0 1 0 63 22 A5.5 5.5 0 1 1 57 12 Z" fill="${c.accent}"/>`,
        bob:  [24, 32, 40, 48, 56].map((x, i) => `<circle cx="${x}" cy="${15 - (i % 2) * 2 + Math.abs(i - 2)}" r="3.2" fill="${i % 2 ? '#fff' : c.accent}"/><circle cx="${x}" cy="${15 - (i % 2) * 2 + Math.abs(i - 2)}" r="1.2" fill="#ffd45e"/>`).join(''),
        side: `<path d="M32 13 L34 6 L37 11 L40 4 L43 11 L46 6 L48 13 Z" fill="#ffd45e" stroke="#c99a1f" stroke-width=".8"/>
               <circle cx="40" cy="9" r="1.4" fill="${c.accent}"/><ellipse cx="60" cy="22" rx="3" ry="4" fill="${c.main}"/>`
    }[st];
    // 손에 든 소품 (오른손)
    const item = {
        twin: `<path d="M58 66 L64 54" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="${starPath(65, 51, 6, 2.6, 5)}" fill="${c.accent}"/>`,
        long: `<path d="M57 70 L66 46" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M66 36 A6 6 0 1 0 72 44 A4.8 4.8 0 1 1 66 36 Z" fill="${c.accent}"/>`,
        bob:  `<path d="M58 67 L60 56" stroke="#3ea97c" stroke-width="1.6"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(60 + 3 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(53 + 3 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="2.4" fill="${c.accent}"/>`).join('')}<circle cx="60" cy="53" r="1.6" fill="#ffd45e"/>`,
        side: `<path d="M60 60 C60 56 66 56 66 60 C66 56 72 56 72 60 C72 64 66 68 66 69 C66 68 60 64 60 60 Z" fill="${c.accent}" stroke="#fff" stroke-width="1"/>`
    }[st];
    // 눈 (노랑은 한쪽 윙크)
    const eye = (x) => `<ellipse cx="${x}" cy="36" rx="4.2" ry="5.6" fill="#2a1a3a"/>
        <ellipse cx="${x}" cy="37.6" rx="3.2" ry="3.8" fill="${c.eye}"/>
        <ellipse cx="${x}" cy="39.4" rx="2.2" ry="1.6" fill="#fff" opacity=".35"/>
        <circle cx="${x + 1.4}" cy="33.8" r="1.7" fill="#fff"/><circle cx="${x - 1.5}" cy="38.6" r=".8" fill="#fff"/>`;
    const wink = (x) => `<path d="M${x - 4} 37 Q${x} 33 ${x + 4} 37" fill="none" stroke="#2a1a3a" stroke-width="1.8" stroke-linecap="round"/>`;
    const eyes = st === 'side' ? wink(32) + eye(48) : eye(32) + eye(48);
    const mouth = {
        twin: `<path d="M36.5 43.5 Q40 48 43.5 43.5 Z" fill="#c2456b"/>`,
        long: `<path d="M37.5 44 Q40 46 42.5 44" fill="none" stroke="#c2456b" stroke-width="1.4" stroke-linecap="round"/>`,
        bob:  `<ellipse cx="40" cy="45" rx="2" ry="1.6" fill="#c2456b"/>`,
        side: `<path d="M37 44 Q40 47.5 43 44" fill="none" stroke="#c2456b" stroke-width="1.5" stroke-linecap="round"/>`
    }[st];
    const frill = Array.from({ length: 9 }, (_, i) => `<circle cx="${21 + i * 4.75}" cy="80" r="2.6" fill="#fff"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" width="160" height="192">
  <ellipse cx="40" cy="92" rx="20" ry="4" fill="#000" opacity=".25"/>
  ${back}
  <rect x="31" y="78" width="6" height="9" fill="#ffe0cc"/><rect x="43" y="78" width="6" height="9" fill="#ffe0cc"/>
  <rect x="29.5" y="84" width="9" height="6" rx="3" fill="${c.main}"/><rect x="41.5" y="84" width="9" height="6" rx="3" fill="${c.main}"/>
  ${frill}
  <path d="M25 62 Q40 58 55 62 L62 80 Q40 84 18 80 Z" fill="${c.main}"/>
  <path d="M30 64 L27 79 M40 63 L40 81 M50 64 L53 79" stroke="#fff" stroke-width="1" opacity=".35"/>
  <rect x="28" y="50" width="24" height="14" rx="4" fill="${c.light}"/>
  <rect x="24.5" y="54" width="5" height="11" rx="2.5" fill="#ffe0cc"/><rect x="50.5" y="54" width="5" height="11" rx="2.5" fill="#ffe0cc"/>
  <circle cx="27" cy="67" r="3" fill="#ffe0cc"/>
  ${item}
  <circle cx="57" cy="66" r="3" fill="#ffe0cc"/>
  <circle cx="26" cy="53" r="5" fill="${c.light}"/><circle cx="54" cy="53" r="5" fill="${c.light}"/>
  <path d="M33 52 L40 56 L33 60 Z M47 52 L40 56 L47 60 Z" fill="${c.main}"/>
  <circle cx="40" cy="56" r="2.4" fill="${c.accent}"/>
  <circle cx="40" cy="31" r="21" fill="${c.hairDark}"/>
  <circle cx="40" cy="34" r="18" fill="#ffe7d6"/>
  <path d="${bangs}" fill="${c.hair}"/>
  ${locks}
  <path d="M28 17 Q35 13 43 14" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>
  ${deco}
  ${eyes}
  <ellipse cx="27" cy="42.5" rx="3.6" ry="2" fill="#ff9bb5" opacity=".7"/>
  <ellipse cx="53" cy="42.5" rx="3.6" ry="2" fill="#ff9bb5" opacity=".7"/>
  ${mouth}
</svg>`;
}

function preloadAssets(scene) {
    const art = { curse: curseSvg() };
    PIECES.forEach((p, i) => { art['blk' + (i + 1)] = blockSvg(p.color, p.dark, p.mark); });
    AVATARS.forEach((a, i) => { art['girl' + i] = chibiGirlSvg(a); });
    for (const [key, svg] of Object.entries(art)) {
        if (scene.textures.exists(key)) continue;
        scene.load.image(key, 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))));
    }
}

function canvasTexture(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    scene.textures.addCanvas(key, c);
}

function makeTextures(scene) {
    canvasTexture(scene, 'spark', 32, 32, (ctx) => {
        const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.8)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    });
    // 별이 반짝이는 밤하늘 배경
    canvasTexture(scene, 'bg', 720, 1280, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 1280);
        g.addColorStop(0, '#1d1536'); g.addColorStop(0.6, '#3a2560'); g.addColorStop(1, '#5a3470');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280);
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 240; i++) {
            ctx.globalAlpha = 0.3 + rnd() * 0.7;
            ctx.fillStyle = rnd() < 0.2 ? '#ffe9a8' : '#ffffff';
            ctx.beginPath(); ctx.arc(rnd() * 720, rnd() * 1280, rnd() * 1.6 + 0.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#ffd6f0';
        ctx.beginPath(); ctx.arc(620, 150, 52, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
    });
}
