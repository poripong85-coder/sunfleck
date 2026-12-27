// 텀블벅 스토리 이미지: 사이트와 같은 '오린 종이' 그림체
// 다시 만들기: node tumblbug/make-images.js tumblbug/images  (playwright 필요)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2];

let seq = 0;
const CUP = 'M29,91 C34,130 52,160 60,188 C66,212 52,240 47,266 C47,273 153,273 153,266 C148,240 134,212 140,188 C148,160 166,130 171,91 C150,83 50,83 29,91 Z';
// 손으로 나눈 자국: 위에서 아래로 살짝 굽이치는 선
const SEAM = 'M100,82 C93,104 107,122 99,146 C92,170 109,190 100,214 C94,232 106,250 100,276';
const LEFT = SEAM + ' L-80,276 L-80,82 Z';
const RIGHT = SEAM + ' L280,276 L280,82 Z';

function defs(n) {
  return `<defs>
    <filter id="cut${n}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${n % 7 + 3}"/>
      <feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feDropShadow in="d" dx="1.2" dy="2.4" stdDeviation="1.6" flood-color="#6b5a44" flood-opacity=".22"/>
    </filter>
    <radialGradient id="dome${n}" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#fffdf2"/><stop offset=".3" stop-color="#fff0b8"/>
      <stop offset=".62" stop-color="#ffdc72" stop-opacity=".55"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="core${n}" cx="50%" cy="100%" r="100%" fx="50%" fy="100%">
      <stop offset="0" stop-color="#fffef6"/><stop offset=".35" stop-color="#fff4c6"/>
      <stop offset=".7" stop-color="#ffe38a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd866" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="warm${n}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe08a" stop-opacity=".9"/><stop offset=".55" stop-color="#ffd98c" stop-opacity=".35"/>
      <stop offset="1" stop-color="#ffd98c" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="L${n}"><path d="${LEFT}"/></clipPath>
    <clipPath id="R${n}"><path d="${RIGHT}"/></clipPath>
    <clipPath id="up${n}"><rect x="-200" y="-200" width="600" height="291"/></clipPath>
  </defs>`;
}
const glow = (n, cx, w, k = 1) => `
  <circle cx="${cx}" cy="${91 - w * .3}" r="${w * 1.5}" fill="url(#dome${n})" opacity="${.55 * k}"/>
  <ellipse cx="${cx}" cy="91" rx="${w * 1.02}" ry="${w * .92}" fill="url(#core${n})" clip-path="url(#up${n})" opacity="${k}"/>`;

// 온전한 조명 하나 (200×280 좌표)
function whole(lit, opt = {}) {
  const n = ++seq;
  return `<svg viewBox="-90 -40 380 330" overflow="visible">${defs(n)}
    ${lit ? glow(n, 100, 71, opt.k || 1) : ''}
    <g filter="url(#cut${n})"><path d="${CUP}" fill="#f8f3eb"/></g>
    ${lit ? `<path d="${CUP}" fill="url(#warm${n})" opacity=".6"/>` : ''}
    ${opt.seam ? `<path d="${SEAM}" fill="none" stroke="#b9ab95" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/>` : ''}
    <ellipse cx="100" cy="90.5" rx="69" ry="5.5" fill="${lit ? '#fff6d2' : '#e8dfd0'}"/>
  </svg>`;
}
// 나누기 전: 온전한 두 조명이 옆구리로 이어진 하나의 조형
function twin(lit, opt = {}) {
  const n = ++seq, d = 54;
  const a = `<path d="${CUP}" transform="translate(${-d},0)" fill="#f8f3eb"/><path d="${CUP}" transform="translate(${d},0)" fill="#f8f3eb"/>`;
  return `<svg viewBox="-190 -40 580 330" overflow="visible">${defs(n)}
    ${lit ? glow(n, 100 - d, 71, opt.k || 1) + glow(n, 100 + d, 71, opt.k || 1) : ''}
    <g filter="url(#cut${n})">${a}</g>
    ${lit ? `<g opacity=".6"><path d="${CUP}" transform="translate(${-d},0)" fill="url(#warm${n})"/><path d="${CUP}" transform="translate(${d},0)" fill="url(#warm${n})"/></g>` : ''}
    ${opt.seam ? `<path d="M100,96 V262" fill="none" stroke="#b9ab95" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/>` : ''}
    <ellipse cx="${100 - d}" cy="90.5" rx="69" ry="5.5" fill="${lit ? '#fff6d2' : '#e8dfd0'}"/>
    <ellipse cx="${100 + d}" cy="90.5" rx="69" ry="5.5" fill="${lit ? '#fff6d2' : '#e8dfd0'}"/>
  </svg>`;
}
// 나눈 반쪽을 자른 면 쪽에서 본 모습: 매끈한 단면 띠 + 오목한 안쪽
const CUP_IN = 'M41,95 C46,132 63,161 71,188 C77,211 64,238 60,258 C80,262 120,262 140,258 C136,238 123,211 129,188 C137,161 154,132 159,95 C140,90 60,90 41,95 Z';
function shellInside() {
  const n = ++seq;
  return `<svg viewBox="-90 -40 380 330" overflow="visible">${defs(n)}
    <linearGradient id="in${n}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#d9cebb"/><stop offset=".5" stop-color="#ece4d6"/><stop offset="1" stop-color="#d4c8b4"/></linearGradient>
    <g filter="url(#cut${n})"><path d="${CUP}" fill="#fbf8f2"/></g>
    <path d="${CUP_IN}" fill="url(#in${n})"/>
    <path d="${CUP_IN}" fill="none" stroke="#e2d8c7" stroke-width="1.5"/>
  </svg>`;
}
// 위에서 본 모습: 동그란 입구가 곧은 선으로 둘로
const topView = (gap) => `<svg viewBox="0 0 220 120" overflow="visible">
  <g fill="#f8f3eb" stroke="#d9cdb9" stroke-width="2">
    <path d="M${110 - gap},20 A40,40 0 0 0 ${110 - gap},100 Z"/>
    <path d="M${110 + gap},20 A40,40 0 0 1 ${110 + gap},100 Z"/>
  </g>
  <g fill="#e8dfd0"><path d="M${110 - gap},30 A30,30 0 0 0 ${110 - gap},90 Z"/><path d="M${110 + gap},30 A30,30 0 0 1 ${110 + gap},90 Z"/></g>
</svg>`;
const putTwin = (svg, cx, bottom, h) => {
  const w = h * 580 / 330, top = bottom - h * (272 + 40) / 330;
  return `<div class="abs" style="left:${cx - w / 2}px;top:${top}px;width:${w}px;height:${h}px">${svg}</div>`;
};
// (예전) 반쪽: side 'L' | 'R', 나눈 면을 조금 어둡게 그려 두께가 보이게
function half(side, lit, opt = {}) {
  const n = ++seq;
  const cx = side === 'L' ? 64 : 136;
  return `<svg viewBox="-90 -40 380 330" overflow="visible">${defs(n)}
    ${lit ? glow(n, cx, 44, opt.k || 1) : ''}
    <g filter="url(#cut${n})"><g clip-path="url(#${side}${n})"><path d="${CUP}" fill="#f8f3eb"/></g></g>
    ${lit ? `<g clip-path="url(#${side}${n})"><path d="${CUP}" fill="url(#warm${n})" opacity=".6"/></g>` : ''}
    <g clip-path="url(#${side}${n})"><path d="${SEAM}" fill="none" stroke="${opt.edge || '#d9cdb9'}" stroke-width="${opt.edgeW || 4}" stroke-linecap="round"/></g>
    <g clip-path="url(#${side}${n})"><ellipse cx="100" cy="90.5" rx="69" ry="5.5" fill="${lit ? '#fff6d2' : '#e8dfd0'}"/></g>
  </svg>`;
}

const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .24 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

function page(w, h, body, { warm = false, halo = null } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500&display=swap" rel="stylesheet">
  <style>
    html,body{margin:0}
    body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:${warm ? '#e5d8bf' : '#ddd6ca'};
      font-family:'Noto Sans KR',sans-serif;color:#2d2a26;letter-spacing:-.01em}
    body::before{content:'';position:absolute;inset:0;background-image:${NOISE};opacity:.32;pointer-events:none;z-index:5}
    .halo{position:absolute;inset:0;pointer-events:none}
    .abs{position:absolute}
    svg{display:block;width:100%;height:100%}
    .cap{position:absolute;left:0;right:0;text-align:center}
    .t{font-weight:400;font-size:44px;line-height:1.45}
    .s{font-weight:300;font-size:24px;line-height:1.7;color:#6f665b;margin-top:14px}
    .em{font-style:italic}
  </style></head><body>
  ${halo ? `<div class="halo" style="background:${halo}"></div>` : ''}
  ${body}</body></html>`;
}
const haloAt = (x, y, r, a = .75) => `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(255,228,140,${a}), rgba(255,216,112,${a * .5}) 32%, rgba(255,212,104,${a * .16}) 60%, rgba(255,212,104,0) 100%)`;
// 조명 하나를 (가운데 x, 바닥 y, 높이 h)로 배치
const put = (svg, cx, bottom, h) => {
  const w = h * 380 / 330, top = bottom - h * (272 + 40) / 330;
  return `<div class="abs" style="left:${cx - w / 2}px;top:${top}px;width:${w}px;height:${h}px">${svg}</div>`;
};
const cap = (top, t, s) => `<div class="cap" style="top:${top}px"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;

// 나뭇잎 사이 빛 조각
function flecks(w, h) {
  let r = 7, out = '';
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = rnd() * h * .78, s = 14 + rnd() * 46, a = .35 + rnd() * .5;
    out += `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * (.6 + rnd() * .4)}" fill="#fff1bd" opacity="${a}" filter="url(#bl)"/>`;
  }
  return `<svg class="abs" style="left:0;top:0;width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}">
    <defs><filter id="bl"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="lf"><feGaussianBlur stdDeviation="14"/></filter></defs>
    <g filter="url(#lf)" opacity=".18" fill="#5b5040">
      ${Array.from({ length: 18 }, (_, i) => `<ellipse cx="${(i * 97) % w}" cy="${(i * 53) % (h * .7)}" rx="${70 + (i % 5) * 20}" ry="${30 + (i % 3) * 14}" transform="rotate(${i * 37} ${(i * 97) % w} ${(i * 53) % (h * .7)})"/>`).join('')}
    </g>${out}</svg>`;
}
// 흙 한 덩이
const clay = `<svg viewBox="0 0 300 200"><defs><filter id="c1" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feDropShadow in="d" dx="2" dy="5" stdDeviation="4" flood-color="#6b5a44" flood-opacity=".25"/></filter></defs>
  <path filter="url(#c1)" fill="#efe6d6" d="M40,170 C20,120 60,70 110,60 C150,40 210,50 245,90 C280,125 270,170 250,178 C190,190 100,192 40,170 Z"/>
  <path fill="#e3d7c3" opacity=".7" d="M70,165 C110,175 190,176 240,165 C230,175 150,182 70,170 Z"/></svg>`;
// 한 바퀴씩 쌓아 올리는 중
function coils() {
  const n = ++seq;
  const rows = [];
  for (let i = 0; i < 9; i++) {
    const y = 262 - i * 20, t = i / 12;
    const half = 50 - Math.sin(t * Math.PI * 1.1) * 4 + (i > 4 ? (i - 4) * 9 : 0);
    rows.push(`<rect x="${100 - half}" y="${y - 10}" width="${half * 2}" height="18" rx="9" fill="#f3ecdf"/>`);
  }
  return `<svg viewBox="-90 -40 380 330" overflow="visible">${defs(n)}
    <g filter="url(#cut${n})">${rows.join('')}</g>
  </svg>`;
}
// 집 창문 틀
const room = (x, y, w, h) => `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:26px;background:rgba(248,243,235,.32);box-shadow:inset 0 0 0 2px rgba(203,194,179,.8)"></div>`;

const IM = [];
const W = 1240;

// 0. 대표 이미지 (4:3, 글자 없음)
IM.push(['00-cover.png', 1240, 930, page(1240, 930,
  put(whole(true), 470, 760, 460) + put(whole(true), 770, 760, 460), { warm: true, halo: haloAt(620, 420, 700, .8) })]);
// 0-1. 대표 이미지 (제목 포함)
IM.push(['00-cover-title.png', 1240, 930, page(1240, 930,
  put(whole(true), 490, 690, 410) + put(whole(true), 750, 690, 410) +
  `<div class="cap" style="top:744px"><div class="t" style="font-size:40px">세상에 하나뿐인 조명, 열심히 빚어 반으로 나눠요</div><div class="s" style="font-size:22px;margin-top:8px">SUNFLECK · CYAN · KINYOMIN</div></div>`,
  { warm: true, halo: haloAt(620, 380, 640, .8) })]);
// 1. sunfleck
IM.push(['01-sunfleck.png', W, 760, page(W, 760, flecks(W, 760) +
  cap(560, '나뭇잎 사이로 떨어지는 작은 빛 조각', '이 빛을 <span class="em">sunfleck</span>이라고 불러요'), { warm: true })]);
// 2. 흙 한 덩이
IM.push(['02-clay.png', W, 760, page(W, 760,
  `<div class="abs" style="left:470px;top:170px;width:300px;height:200px">${clay}</div>` +
  cap(500, '한 덩이 흙에서 시작해요', '틀로 찍어 내지 않아요. 흙을 고르는 것부터 손으로 해요'))]);
// 3. 빚기
IM.push(['03-shaping.png', W, 760, page(W, 760,
  put(coils(), 620, 430, 380) + cap(500, '손으로 한 바퀴씩, 열심히 빚어요', '쌓고, 다듬고, 말리고, 가마에서 구워요'))]);
// 4. 하나뿐인 조명
IM.push(['04-one-of-a-kind.png', W, 760, page(W, 760,
  put(whole(true), 620, 440, 400) + cap(500, '세상에 하나뿐인 조명', '같은 마음으로 빚어도, 똑같은 조명은 두 번 나오지 않아요'),
  { warm: true, halo: haloAt(620, 200, 520, .75) })]);
// 5. 반으로 나누기: 하나 → 곧게 나눈 두 쪽 → 각각 온전한 조명
{
  const arrow = (x) => `<svg class="abs" style="left:${x}px;top:200px;width:60px;height:24px" viewBox="0 0 60 24"><path d="M4,12 H52 M42,4 L52,12 L42,20" fill="none" stroke="#9a8d7b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const label = (x, t) => `<div class="abs" style="left:${x - 140}px;top:390px;width:280px;text-align:center;font-size:24px;font-weight:400">${t}</div>`;
  const top = (x, gap) => `<div class="abs" style="left:${x - 100}px;top:446px;width:200px;height:110px">${gap ? topView(gap) : `<svg viewBox="0 0 220 120"><circle cx="110" cy="60" r="40" fill="#f8f3eb" stroke="#d9cdb9" stroke-width="2"/><circle cx="110" cy="60" r="30" fill="#e8dfd0"/></svg>`}</div>`;
  IM.push(['05-split.png', W, 780, page(W, 780,
    put(whole(false), 210, 360, 300) + label(210, '하나로 빚어요') + top(210, 0) + `<div class="abs" style="left:0;top:540px;width:1240px;text-align:center;font-size:17px;color:#9a8d7b"></div>` + arrow(345) +
    put(shellInside(), 535, 360, 300) + put(whole(false), 705, 360, 300) + label(620, '곧게 반으로 나눠요') + top(620, 12) + arrow(820) +
    put(whole(true), 975, 360, 260) + put(whole(true), 1115, 360, 260) + label(1045, '각각 온전한 조명이 돼요') +
    `<div class="abs" style="left:905px;top:360px;width:280px;height:2px;background:#cbc2b3"></div>` +
    `<div class="cap" style="top:590px"><div class="t">그 하나를, 반으로 나눠요</div><div class="s">나눈 자리는 매끈하게 다듬어, 반쪽 하나가 그대로 조명이 돼요</div></div>`)]);
}
// 6. 서로에게만 맞는 반쪽
IM.push(['06-perfect-fit.png', W, 760, page(W, 760,
  put(whole(false), 480, 440, 360) + put(whole(false), 760, 440, 360) +
  cap(500, '하나만으로도 온전한 조명', '나눈 자리까지 매끈하게 다듬어, 반쪽이 그대로 하나의 조명이 돼요'))]);
// 7. 두 집
IM.push(['07-two-homes.png', W, 820, page(W, 820,
  room(110, 70, 440, 420) + room(690, 70, 440, 420) +
  put(whole(true), 330, 450, 300) + put(whole(true), 910, 450, 300) +
  `<svg class="abs" style="left:0;top:0;width:${W}px;height:820px" viewBox="0 0 ${W} 820"><path d="M420,150 C540,40 700,40 820,150" fill="none" stroke="#c9a44c" stroke-width="2.4" stroke-dasharray="3 10" stroke-linecap="round" opacity=".8"/></svg>` +
  cap(560, '멀리 있어도, 같은 빛의 반쪽', '내 방의 빛, 그 나머지 반은 소중한 사람의 방에'),
  { warm: true, halo: `${haloAt(330, 230, 300, .55)}, ${haloAt(910, 230, 300, .55)}` })]);
// 8. 다시 하나
IM.push(['08-together.png', W, 760, page(W, 760,
  put(whole(true), 620, 440, 400) +
  cap(500, '다시 맞대면, 하나의 빛', '빛은 나누어도 줄어들지 않아요. 두 곳이 밝아질 뿐이에요'),
  { warm: true, halo: haloAt(620, 200, 560, .85) })]);
// 9. 손으로 빚어 모두 달라요
{
  const v = (sx, sy, rot) => `<div class="abs" style="transform:scale(${sx},${sy}) rotate(${rot}deg);transform-origin:50% 100%;inset:0">${whole(false)}</div>`;
  const box = (x, inner) => `<div class="abs" style="left:${x}px;top:130px;width:300px;height:300px">${inner}</div>`;
  IM.push(['09-handmade.png', W, 760, page(W, 760,
    box(190, v(.96, 1.02, -2)) + box(470, v(1.04, .97, 1)) + box(750, v(.98, 1.05, 2.5)) +
    cap(500, '손으로 빚어, 모두 조금씩 달라요', '모양·결·색의 차이와 작은 기포, 철점은 손과 가마가 남긴 흔적이에요'))]);
}
// 10. 만드는 과정 (일정)
{
  const steps = ['펀딩', '빚기', '말리기·굽기', '반으로 나누기', '조립·점등 검사', '포장·발송'];
  const x0 = 130, dx = (W - 260) / (steps.length - 1);
  const dots = steps.map((s, i) => `<div class="abs" style="left:${x0 + dx * i - 90}px;top:330px;width:180px;text-align:center">
      <div style="width:22px;height:22px;border-radius:50%;margin:0 auto;background:${i === 0 ? '#ffcf4a' : '#f8f3eb'};box-shadow:0 2px 4px rgba(107,90,68,.25)"></div>
      <div style="margin-top:18px;font-size:24px;font-weight:400">${s}</div>
</div>`).join('');
  IM.push(['10-schedule.png', W, 620, page(W, 620,
    `<div class="abs" style="left:${x0}px;top:340px;width:${W - 260}px;height:2px;background:#cbc2b3"></div>` + dots +
    `<div class="cap" style="top:120px"><div class="t">이렇게 만들어 보내 드려요</div><div class="s">손으로 하는 일이라, 날씨와 가마에 따라 며칠 늦어질 수 있어요</div></div>`)]);
}
// 11. 선물 구성
{
  const items = [
    ['얼리버드 · 반반 조명', '반으로 나뉜 조명 1쌍<br>메시지 카드', '한정'],
    ['반반 조명', '반으로 나뉜 조명 1쌍<br>메시지 카드', ''],
    ['반쪽을 그 사람에게', '1쌍 + 선물 포장<br>반쪽은 다른 주소로 따로 배송', ''],
    ['함께 빚는 하루', '작업실에서 둘이 함께 빚고<br>반으로 나눠 각자 배송', '2인'],
  ];
  const cw = 250, gap = 26, x0 = (W - (cw * 4 + gap * 3)) / 2;
  const cards = items.map(([t, s, b], i) => `<div class="abs" style="left:${x0 + i * (cw + gap)}px;top:200px;width:${cw}px;height:420px;border-radius:22px;background:#e9e3d8;box-shadow:0 6px 18px rgba(107,90,68,.12)">
      <div class="abs" style="left:0;top:0;width:${cw}px;height:220px;overflow:hidden">${i === 3 ? put(coils(), cw / 2, 205, 190) : put(whole(true), cw / 2 - 48, 205, 160) + put(whole(true), cw / 2 + 48, 205, 160)}</div>
      <div class="abs" style="left:0;right:0;top:230px;text-align:center;font-size:24px;font-weight:500">${t}</div>
      <div class="abs" style="left:14px;right:14px;top:276px;text-align:center;font-size:18px;line-height:1.6;color:#6f665b">${s}</div>
      ${b ? `<div class="abs" style="left:50%;transform:translateX(-50%);top:364px;font-size:16px;padding:4px 14px;border-radius:999px;background:#2d2a26;color:#f8f3eb">${b}</div>` : ''}
    </div>`).join('');
  IM.push(['11-rewards.png', W, 700, page(W, 700,
    `<div class="cap" style="top:70px"><div class="t">선물 구성</div></div>` + cards)]);
}

// 12. 제작 과정 6단계
{
  const kiln = `<svg viewBox="0 0 200 200"><rect x="30" y="40" width="140" height="140" rx="22" fill="#e6dccb" stroke="#cbbfa9" stroke-width="3"/><rect x="52" y="64" width="96" height="78" rx="14" fill="#5a4a3a"/><path d="M78,142 C74,120 92,112 86,92 C102,104 106,96 104,84 C120,100 126,122 122,142 Z" fill="#f2b65a"/><path d="M90,142 C88,128 98,122 96,110 C106,120 112,130 110,142 Z" fill="#ffe2a0"/><circle cx="100" cy="162" r="6" fill="#b9ab94"/><rect x="88" y="18" width="24" height="24" rx="6" fill="#d9cdb9"/></svg>`;
  const steps = [
    ['흙 고르기', '한 덩이 흙을 골라 반죽해요', `<div class="abs" style="left:-80px;top:40px;width:300px;height:200px">${clay}</div>`],
    ['손으로 쌓아 빚기', '틀 없이 한 바퀴씩 쌓아 올려요', put(coils(), 70, 250, 220)],
    ['다듬고 말리기', '손끝으로 결을 다듬고 천천히 말려요', put(whole(false), 70, 250, 210)],
    ['곧게 반으로 나누기', '나눈 자리는 매끈하게 다듬어요', put(shellInside(), 70, 250, 210)],
    ['가마에서 굽기', '나눈 두 쪽을 함께 단단하게 구워요', `<div class="abs" style="left:-30px;top:60px;width:200px;height:200px">${kiln}</div>`],
    ['전구 달고 켜기', 'KC 인증 부품으로 조립하고 검사해요', put(whole(true), 70, 250, 210)],
  ];
  const cw = 360, ch = 380, x0 = 80, y0 = 150;
  let body = `<div class="abs" style="left:0;top:56px;width:${W}px;text-align:center;font-size:40px;font-weight:500">이렇게 만들어요</div>`;
  steps.forEach(([t, d, art], i) => {
    const c = i % 3, r = Math.floor(i / 3), x = x0 + c * (cw + 20), y = y0 + r * (ch + 20);
    body += `<div class="abs" style="left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;border-radius:26px;background:rgba(248,243,235,.5);box-shadow:inset 0 0 0 2px rgba(203,194,179,.7)">
      <div class="abs" style="left:24px;top:20px;width:40px;height:40px;border-radius:50%;background:#c9a44c;color:#fff;font-size:22px;font-weight:600;line-height:40px;text-align:center">${i + 1}</div>
      <div class="abs" style="left:${cw / 2 - 70}px;top:0;width:140px;height:270px">${art}</div>
      <div class="abs" style="left:0;top:280px;width:${cw}px;text-align:center;font-size:26px;font-weight:500">${t}</div>
      <div class="abs" style="left:0;top:322px;width:${cw}px;text-align:center;font-size:18px;color:#8a7d6b">${d}</div></div>`;
  });
  IM.push(['12-making.png', W, 960, page(W, 960, body)]);
}

// 영상용 그림 한 쌍 (꺼짐/켜짐), 4:5
IM.push(['v-off.png', 864, 1080, page(864, 1080, put(whole(false), 432, 860, 560))]);
IM.push(['v-on.png', 864, 1080, page(864, 1080, put(whole(true), 432, 860, 560), { warm: true, halo: haloAt(432, 330, 620, .85) })]);

// 텀블벅 대표 이미지: 정사각형(1:1), 1200px, 글자 없음 — 최대 5장 슬라이더
{
  const S = 1200;
  const sq = (name, body, o) => IM.push([name, S, S, page(S, S, body, o)]);
  sq('sq-1-pair.png', put(whole(true), 440, 880, 520) + put(whole(true), 760, 880, 520), { warm: true, halo: haloAt(600, 470, 760, .8) });
  sq('sq-2-one.png', put(whole(true), 600, 900, 640), { warm: true, halo: haloAt(600, 430, 720, .8) });
  sq('sq-3-split.png',
    put(whole(false), 260, 420, 280) + put(shellInside(), 860, 420, 280) + put(whole(false), 1010, 420, 280) +
    `<svg class="abs" style="left:430px;top:240px;width:340px;height:40px" viewBox="0 0 340 40"><path d="M10,20 H320 M306,8 L320,20 L306,32" fill="none" stroke="#9a8d7b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>` +
    put(whole(true), 470, 1000, 380) + put(whole(true), 730, 1000, 380) +
    `<div class="abs" style="left:300px;top:1000px;width:600px;height:2px;background:#cbc2b3"></div>`,
    { halo: haloAt(600, 760, 560, .7) });
  sq('sq-4-two-homes.png',
    room(70, 300, 500, 600) + room(630, 300, 500, 600) +
    put(whole(true), 320, 820, 380) + put(whole(true), 880, 820, 380) +
    `<svg class="abs" style="left:0;top:0;width:${S}px;height:${S}px" viewBox="0 0 ${S} ${S}"><path d="M380,360 C500,200 700,200 820,360" fill="none" stroke="#c9a44c" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round" opacity=".8"/></svg>`,
    { warm: true, halo: `${haloAt(320, 520, 360, .55)}, ${haloAt(880, 520, 360, .55)}` });
  sq('sq-5-flecks.png', flecks(S, S) + put(whole(true), 600, 1000, 460), { warm: true, halo: haloAt(600, 680, 520, .6) });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 1 });
  for (const [name, w, h, html] of IM) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}/${name}` });
    console.log(name);
  }
  await b.close();
})();
