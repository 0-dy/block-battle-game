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

// 플레이어 4명 아바타 색 (치비 마법소녀)
const AVATARS = [
    { hair: '#ff9ccf', hairDark: '#d76aa6', eye: '#ff4f9a', top: '#ffffff', collar: '#ff7eb6', skirt: '#ff7eb6', ribbon: '#ffd45e' },
    { hair: '#8fd0ff', hairDark: '#4f8fd0', eye: '#2a7fff', top: '#ffffff', collar: '#5aa8ff', skirt: '#5aa8ff', ribbon: '#ff8fc8' },
    { hair: '#8ff0c4', hairDark: '#45b98a', eye: '#1fae6e', top: '#ffffff', collar: '#45c890', skirt: '#45c890', ribbon: '#c7a3ff' },
    { hair: '#ffe08a', hairDark: '#d8ad3c', eye: '#e08a00', top: '#ffffff', collar: '#ffb648', skirt: '#ffb648', ribbon: '#7cc6ff' }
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
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" width="160" height="192">
  <ellipse cx="40" cy="92" rx="20" ry="4" fill="#000" opacity=".25"/>
  <path d="M10 34 Q8 66 18 74 L24 50 Z M70 34 Q72 66 62 74 L56 50 Z" fill="${c.hairDark}"/>
  <path d="M26 62 L54 62 L60 80 L20 80 Z" fill="${c.skirt}"/>
  <rect x="27" y="50" width="26" height="15" rx="4" fill="${c.top}"/>
  <path d="M27 50 L40 60 L53 50 L53 55 L40 64 L27 55 Z" fill="${c.collar}"/>
  <path d="M36 60 L40 63 L44 60 L42 68 L40 65 L38 68 Z" fill="${c.ribbon}"/>
  <rect x="22" y="52" width="6" height="12" rx="3" fill="${c.top}"/>
  <rect x="52" y="52" width="6" height="12" rx="3" fill="${c.top}"/>
  <circle cx="25" cy="65" r="3" fill="#ffe0cc"/>
  <circle cx="56" cy="64" r="3" fill="#ffe0cc"/>
  <rect x="31" y="79" width="6" height="8" fill="#ffe0cc"/>
  <rect x="43" y="79" width="6" height="8" fill="#ffe0cc"/>
  <rect x="30" y="84" width="8" height="5" rx="2" fill="#4a2a1a"/>
  <rect x="42" y="84" width="8" height="5" rx="2" fill="#4a2a1a"/>
  <circle cx="40" cy="32" r="22" fill="${c.hairDark}"/>
  <circle cx="40" cy="34" r="18" fill="#ffe7d6"/>
  <path d="M20 32 Q22 12 40 11 Q58 12 60 32 Q54 22 46 24 Q42 18 38 24 Q30 20 20 32 Z" fill="${c.hair}"/>
  <path d="M22 30 Q20 44 24 50 L26 34 Z M58 30 Q60 44 56 50 L54 34 Z" fill="${c.hair}"/>
  <path d="${starPath(56, 16, 7, 3, 5)}" fill="${c.ribbon}"/>
  <ellipse cx="32" cy="36" rx="4" ry="5.5" fill="#2a1a3a"/>
  <ellipse cx="48" cy="36" rx="4" ry="5.5" fill="#2a1a3a"/>
  <ellipse cx="32" cy="37.5" rx="3" ry="3.5" fill="${c.eye}"/>
  <ellipse cx="48" cy="37.5" rx="3" ry="3.5" fill="${c.eye}"/>
  <circle cx="33.3" cy="34" r="1.6" fill="#fff"/>
  <circle cx="49.3" cy="34" r="1.6" fill="#fff"/>
  <ellipse cx="27" cy="42" rx="3.5" ry="2" fill="#ff9bb5" opacity=".7"/>
  <ellipse cx="53" cy="42" rx="3.5" ry="2" fill="#ff9bb5" opacity=".7"/>
  <path d="M37 44 Q40 47 43 44" fill="none" stroke="#c2456b" stroke-width="1.4" stroke-linecap="round"/>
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
