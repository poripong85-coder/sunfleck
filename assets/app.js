/* SUNFLECK — 조명 숍 (빌드 도구 없이 동작하는 정적 사이트) */
(function () {
  'use strict';

  const $app = document.getElementById('app');
  const CART_KEY = 'sunfleck.cart';

  /* ---------- helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = (n) => n.toLocaleString('ko-KR') + SHOP.currency;
  const brandOf = (id) => BRANDS.find((b) => b.id === id);
  const catOf = (id) => CATEGORIES.find((c) => c.id === id);
  const productOf = (id) => PRODUCTS.find((p) => p.id === id);

  /* ---------- 종이를 오려 붙인 듯한 조명 그림 (사진이 없을 때) ---------- */
  let svgSeq = 0;

  // 컵 모양 도자기 램프: 넓게 벌어진 입구 → 허리 → 살짝 넓은 바닥
  const CUP = 'M29,91 C34,130 52,160 60,188 C66,212 52,240 47,266 C47,273 153,273 153,266 C148,240 134,212 140,188 C148,160 166,130 171,91 C150,83 50,83 29,91 Z';
  // 오려 낸 종이처럼 가장자리를 살짝 흔들고, 아주 옅은 그림자를 준다
  function defs(n) {
    return `<defs>
      <filter id="cut${n}" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="${n % 7 + 3}"/>
        <feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feDropShadow in="d" dx="1.2" dy="2.4" stdDeviation="1.6" flood-color="#6b5a44" flood-opacity=".22"/>
      </filter>
      <radialGradient id="dome${n}" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#fffdf2"/>
        <stop offset=".3" stop-color="#fff0b8"/>
        <stop offset=".62" stop-color="#ffdc72" stop-opacity=".55"/>
        <stop offset="1" stop-color="#ffd25a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="core${n}" cx="50%" cy="100%" r="100%" fx="50%" fy="100%">
        <stop offset="0" stop-color="#fffef6"/>
        <stop offset=".35" stop-color="#fff4c6"/>
        <stop offset=".7" stop-color="#ffe38a" stop-opacity=".75"/>
        <stop offset="1" stop-color="#ffd866" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="warm${n}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe08a" stop-opacity=".9"/>
        <stop offset=".55" stop-color="#ffd98c" stop-opacity=".35"/>
        <stop offset="1" stop-color="#ffd98c" stop-opacity="0"/>
      </linearGradient>
    </defs>`;
  }

  // 빛: 입구(cx, y) 위에 얹힌 밝은 반원 돔 + 주변으로 번지는 옅은 빛
  const dome = (n, cx, y, w) => `<g class="glow">
      <circle cx="${cx}" cy="${y - w * .3}" r="${w * 1.5}" fill="url(#dome${n})" opacity=".55"/>
      <clipPath id="up${n}"><rect x="${cx - w * 1.2}" y="${y - w * 1.2}" width="${w * 2.4}" height="${w * 1.2}"/></clipPath>
      <ellipse cx="${cx}" cy="${y}" rx="${w * 1.02}" ry="${w * .92}" fill="url(#core${n})" clip-path="url(#up${n})"/>
    </g>`;

  // 한 덩어리 몸체 + 안쪽이 따뜻해지는 층
  const body = (n, d) => `
    <g filter="url(#cut${n})"><path d="${d}" fill="#f8f3eb"/></g>
    <path class="warm" d="${d}" fill="url(#warm${n})"/>`;

  function cupLamp(n, withCord) {
    return `
      ${dome(n, 100, 91, 71)}
      ${withCord ? `<path class="cord" d="M148,268 C178,290 204,292 226,280" fill="none" stroke="#f8f3eb" stroke-width="3.2" stroke-linecap="round" filter="url(#cut${n})"/>` : ''}
      ${body(n, CUP)}
      <ellipse cx="100" cy="90.5" rx="69" ry="5.5" fill="#e8dfd0"/>
      <ellipse class="rim" cx="100" cy="90.5" rx="69" ry="5.5" fill="#fff6d2"/>`;
  }

  const SHAPES = {
    cup: (n) => cupLamp(n, false),
    table: (n) => cupLamp(n, false),
    pendant: (n) => `
      <g class="glow"><path d="M46,176 L14,298 L186,298 L154,176 Z" fill="url(#dome${n})" opacity=".8"/></g>
      <path d="M100,0 V84" stroke="#f8f3eb" stroke-width="2.4"/>
      ${body(n, 'M38,176 C38,118 70,84 100,84 C130,84 162,118 162,176 C130,184 70,184 38,176 Z')}
      <ellipse class="rim" cx="100" cy="177" rx="60" ry="5" fill="#fff6d2"/>`,
    wall: (n) => `
      ${dome(n, 100, 120, 56)}
      <g filter="url(#cut${n})"><rect x="76" y="96" width="48" height="150" rx="6" fill="#efe8dc"/></g>
      ${body(n, 'M44,120 C70,112 130,112 156,120 C154,190 126,220 100,220 C74,220 46,190 44,120 Z')}
      <ellipse class="rim" cx="100" cy="119.5" rx="55" ry="4.5" fill="#fff6d2"/>`,
    floor: (n) => `
      ${dome(n, 100, 58, 44)}
      <g filter="url(#cut${n})">
        <path d="M100,120 V272" stroke="#f8f3eb" stroke-width="5"/>
        <ellipse cx="100" cy="274" rx="40" ry="8" fill="#f8f3eb"/>
      </g>
      ${body(n, 'M56,58 C80,52 120,52 144,58 C138,86 130,112 126,126 C110,130 90,130 74,126 C70,112 62,86 56,58 Z')}
      <ellipse class="rim" cx="100" cy="57.5" rx="44" ry="4" fill="#fff6d2"/>`,
    moonjar: (n) => `
      <g class="glow"><circle cx="100" cy="160" r="120" fill="url(#dome${n})"/></g>
      ${body(n, 'M74,70 C74,62 126,62 126,70 C126,78 120,82 132,86 C178,100 186,150 180,186 C174,226 142,252 112,256 C108,262 92,262 88,256 C58,252 26,226 20,186 C14,150 22,100 68,86 C80,82 74,78 74,70 Z')}`,
  };

  function lampSVG(shape) {
    const n = ++svgSeq;
    const draw = SHAPES[shape] || SHAPES.cup;
    return `<svg class="lamp" viewBox="-30 -10 260 310" aria-hidden="true" focusable="false">${defs(n)}${draw(n)}</svg>`;
  }

  function visual(p) {
    return p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : lampSVG(p.shape || p.category);
  }

  // 벽 스위치 (토글 레버)
  function switchSVG() {
    const n = ++svgSeq;
    return `<svg viewBox="0 0 60 92" aria-hidden="true" focusable="false">${defs(n)}
      <g filter="url(#cut${n})"><rect x="5" y="4" width="50" height="84" rx="12" fill="#f8f3eb"/></g>
      <circle class="led" cx="30" cy="12.5" r="2.4"/>
      <rect x="21" y="20" width="18" height="56" rx="9" fill="#e6ddcf"/>
      <g class="knob"><circle cx="30" cy="62" r="10.5" fill="#fbf8f2" filter="url(#cut${n})"/></g>
    </svg>`;
  }

  /* ---------- cart ---------- */
  let memCart = null; // 저장소를 못 쓰는 환경에서는 메모리에 보관
  const cart = {
    read() { if (memCart) return memCart; try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; } catch { return {}; } },
    write(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch { memCart = c; } updateBadge(); },
    add(id, qty) { const c = this.read(); c[id] = Math.min(99, (c[id] || 0) + qty); this.write(c); },
    set(id, qty) { const c = this.read(); if (qty <= 0) delete c[id]; else c[id] = Math.min(99, qty); this.write(c); },
    lines() {
      return Object.entries(this.read())
        .map(([id, qty]) => ({ p: productOf(id), qty }))
        .filter((l) => l.p);
    },
  };
  function updateBadge() {
    const n = cart.lines().reduce((s, l) => s + l.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = n; });
  }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- 메뉴 (좌측 상단 세 줄) ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const drawer = document.getElementById('drawer');

  function renderDrawer() {
    document.getElementById('drawer-list').innerHTML = `<a class="d-try" href="#/try">우리 집에 놓아보기<span>내 방 사진에 조명을 놓아 봐요</span></a>` + BRANDS.map((b) => {
      const list = PRODUCTS.filter((p) => p.brand === b.id);
      if (!list.length) return '';
      return `<section>
        <h2><a href="#/brand/${esc(b.id)}">${esc(b.nameEn)} <span>${esc(b.name)}</span></a></h2>
        <ul>${list.map((p) => `<li><a class="d-item" href="#/product/${esc(p.id)}">
          <span class="d-thumb">${visual(p)}</span>
          <span><span class="d-name">${esc(p.name)}</span><span class="d-price">${won(p.price)}</span></span>
        </a></li>`).join('')}</ul>
      </section>`;
    }).join('') + `<a class="d-all" href="#/shop">전체 조명 보기</a>`;
  }

  function openMenu() {
    document.body.classList.add('menu-open');
    drawer.inert = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', '메뉴 닫기');
    drawer.querySelector('.close-btn').focus();
  }
  function closeMenu(returnFocus) {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    drawer.inert = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', '메뉴 열기');
    if (returnFocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', () =>
    document.body.classList.contains('menu-open') ? closeMenu(true) : openMenu());
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeMenu(true);
    else if (e.target.closest('.drawer a')) closeMenu(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(true); });

  /* ---------- pieces ---------- */
  function productCard(p) {
    const b = brandOf(p.brand);
    return `<a class="product-card" href="#/product/${esc(p.id)}">
      <div class="thumb">${visual(p)}</div>
      <div class="meta">
        <div class="brand">${esc(b ? b.nameEn : '')}</div>
        <div class="name">${esc(p.name)}</div>
        <div class="price">${won(p.price)}</div>
      </div></a>`;
  }

  function brandCard(b) {
    const first = PRODUCTS.find((p) => p.brand === b.id);
    return `<a class="brand-card" href="#/brand/${esc(b.id)}">
      <div class="thumb">${first ? visual(first) : lampSVG('cup')}</div>
      <div>
        <span class="tag">${b.type === 'atelier' ? '직접 제작' : '입점 브랜드'}</span>
        <h3>${esc(b.nameEn)} <small class="muted">${esc(b.name)}</small></h3>
        <p>${esc(b.tagline)}</p>
      </div></a>`;
  }

  function partnerCTA() {
    return `<div class="partner-cta">
      <h3>함께할 조명 브랜드를 찾습니다</h3>
      <p>좋은 빛을 만드는 브랜드라면 규모와 상관없이 입점 문의를 주세요.</p>
      <a class="btn ghost" href="mailto:${esc(SHOP.contactEmail)}?subject=${encodeURIComponent('[입점 문의] ')}">입점 문의하기</a>
    </div>`;
  }

  /* ---------- 첫 화면: 타일 위 실제 도자기 스탠드 + 줄 스위치 ---------- */
  let lit = false;

  function pageHome() {
    const n = ++svgSeq;
    return `<section class="scene">
        <h1 class="sr-only">${esc(SHOP.name)}</h1>
        <div class="stage">
          <div class="halo" aria-hidden="true"></div>
          <svg class="hero-lamp" viewBox="0 0 200 300" aria-hidden="true" focusable="false">${defs(n)}${cupLamp(n, true)}</svg>
          <button class="switch" type="button" aria-pressed="${lit}" aria-label="조명 켜기">${switchSVG()}</button>
        </div>
        <a class="try-cta" href="#/try">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 17h5M10.5 14.5h3l.8-4.5h-4.6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 7.5v2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          우리 집에 조명 놓아보기
        </a>
      </section>`;
  }

  function setLit(on) {
    lit = on;
    document.body.classList.toggle('lit', on);
    const sw = document.querySelector('.switch');
    if (sw) { sw.setAttribute('aria-pressed', String(on)); sw.setAttribute('aria-label', on ? '조명 끄기' : '조명 켜기'); }
  }

  function bindHome() {
    document.querySelector('.switch').addEventListener('click', () => setLit(!lit));
    document.querySelector('.hero-lamp').addEventListener('click', () => setLit(!lit));
    setLit(lit);
  }

  /* ---------- 우리 집에 놓아보기: 방 사진 위에 조명을 놓아 보는 화면 ---------- */
  // 조명 그림을 <img>와 저장용 캔버스에서 쓸 수 있게 SVG 파일 주소로 만든다
  function lampImageURL(shape, on) {
    const css = on ? '.warm{opacity:.6}' : '.glow,.warm,.rim{opacity:0}';
    const svg = lampSVG(shape).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace('<defs>', `<style>${css}</style><defs>`);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // 빛이 나오는 자리(조명 상자 안 비율)와 처음 놓일 크기·위치
  const LIGHT = {
    cup: { lx: .5, ly: .33, h: .3, y: .62 }, table: { lx: .5, ly: .33, h: .3, y: .62 },
    pendant: { lx: .5, ly: .6, h: .28, y: .26 }, wall: { lx: .5, ly: .42, h: .24, y: .36 },
    floor: { lx: .5, ly: .22, h: .55, y: .55 }, moonjar: { lx: .5, ly: .55, h: .28, y: .64 },
  };
  let tryCatalog = null;
  function catalog() {
    if (tryCatalog) return tryCatalog;
    tryCatalog = PRODUCTS.map((p) => {
      const shape = p.shape || p.category;
      const L = LIGHT[shape] || LIGHT.cup;
      return { id: p.id, product: p.id, name: p.name, aspect: 260 / 310, off: lampImageURL(shape, false), on: lampImageURL(shape, true), ...L };
    });
    return tryCatalog;
  }

  const tryState = { photo: null, natural: null, room: null, items: [], sel: -1, on: true, dim: .22, seq: 0 };

  const SAMPLE_ROOM = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
    <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7dcc7"/><stop offset="1" stop-color="#dccfb6"/></linearGradient>
    <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98d63"/><stop offset="1" stop-color="#9c7350"/></linearGradient></defs>
    <rect width="1600" height="1200" fill="url(#w)"/>
    <rect x="1020" y="170" width="380" height="470" rx="6" fill="#cfe0e4"/><rect x="1020" y="170" width="380" height="470" rx="6" fill="none" stroke="#f4efe6" stroke-width="22"/><path d="M1210 170V640M1020 405H1400" stroke="#f4efe6" stroke-width="12"/>
    <rect y="880" width="1600" height="320" fill="url(#f)"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 - 60} 1200 L${i * 200 + 40} 880" stroke="#8d6646" stroke-width="3" opacity=".35"/>`).join('')}
    <rect x="300" y="700" width="560" height="40" rx="8" fill="#7a5a40"/><rect x="330" y="740" width="500" height="150" fill="#6a4d36"/>
    <rect x="1080" y="760" width="360" height="160" rx="70" fill="#2f3b37"/><rect x="1060" y="700" width="400" height="110" rx="55" fill="#3a4843"/>
  </svg>`);

  // 올린 사진을 작게 줄여 살펴보고, 조명이 자연스럽게 앉을 자리와 사진의 밝기·색감을 찾는다
  function analyzeRoom(img) {
    const fallback = { tone: 'none', toneOn: 'none', spots: [.5, .3, .7, .18, .82].map((x) => ({ x, floor: .86 })) };
    try {
      const w = 96, h = Math.max(24, Math.round(96 * img.naturalHeight / img.naturalWidth));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      const L = new Float32Array(w * h);
      let sr = 0, sg = 0, sb = 0;
      for (let i = 0; i < w * h; i++) {
        const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
        sr += r; sg += gg; sb += b; L[i] = (.299 * r + .587 * gg + .114 * b) / 255;
      }
      const n = w * h, mean = (.299 * sr + .587 * sg + .114 * sb) / n / 255;
      const warm = (sr - sb) / n / 255; // 노란 기운
      // 칸마다 아래쪽 절반에서 가로로 이어지는 경계(바닥과 벽, 책상·조리대 윗면)를 찾아 그 위를 앉을 자리로 봄
      const cols = 16, ya = Math.round(h * .52), yb = Math.round(h * .95);
      const surf = [];
      for (let k = 0; k < cols; k++) {
        const xa = Math.max(1, Math.round(k * w / cols)), xb = Math.min(w - 1, Math.round((k + 1) * w / cols));
        let bestY = Math.round(h * .86), bestS = 0;
        for (let y = ya; y < yb; y++) {
          let e = 0;
          for (let x = xa; x < xb; x++) e += Math.abs(L[(y + 1) * w + x] - L[(y - 1) * w + x]);
          const s = e / (xb - xa) * (.75 + .5 * (y / h));
          if (s > bestS) { bestS = s; bestY = y; }
        }
        // 경계 위쪽(조명이 서 있을 자리)이 얼마나 비어 있는지
        const top = Math.max(0, bestY - Math.round(h * .28));
        let busy = 0, m = 0;
        for (let y = top; y < bestY - 1; y++) for (let x = xa; x < xb; x++) {
          busy += Math.abs(L[y * w + x + 1] - L[y * w + x - 1]) + Math.abs(L[(y + 1) * w + x] - L[(y - 1) * w + x]); m++;
        }
        surf.push({ x: (k + .5) / cols, y: bestY / h, edge: bestS, busy: busy / Math.max(1, m) });
      }
      // 옆 칸과 높이가 비슷하면 평평한 면으로 봄
      const spots = surf.map((c, k) => {
        const nb = [surf[k - 1], surf[k + 1]].filter(Boolean);
        const flat = nb.filter((o) => Math.abs(o.y - c.y) < .035).length / nb.length;
        const ok = c.edge > .035 ? 1 : 0;
        return { x: c.x, floor: Math.min(.93, Math.max(.6, c.y + .01)),
          score: c.busy * 1.6 - flat * .06 - ok * .05 + Math.abs(c.x - .5) * .05 };
      }).filter((c) => c.x > .1 && c.x < .9).sort((a, b) => a.score - b.score)
        .reduce((acc, c) => (acc.every((o) => Math.abs(o.x - c.x) > .15) ? acc.concat(c) : acc), []);
      // 사진이 어두우면 조명도 어둡게, 노르스름하면 조명도 따뜻하게
      const br = Math.max(.62, Math.min(1.04, .5 + mean * .95));
      const sp = Math.max(0, Math.min(.35, warm * 1.6));
      return { tone: `brightness(${br.toFixed(3)}) sepia(${sp.toFixed(3)})`, toneOn: `brightness(${Math.min(1, .3 + br * .7).toFixed(3)}) sepia(${(sp * .6).toFixed(3)})`, spots: spots.length ? spots : fallback.spots };
    } catch (e) { return fallback; }
  }

  function pageTry() {
    const list = catalog();
    return `<div class="try">
      <h1 class="page-title">우리 집에 놓아보기</h1>
      <p class="muted try-lead">방 사진을 올리고 조명을 골라, 놓고 싶은 자리로 끌어다 놓아 보세요. 사진은 이 기기 안에서만 쓰이고 어디에도 올라가지 않아요.</p>
      <div class="try-grid">
        <div>
          <div id="stage" class="try-stage">
            <div class="drop" id="drop">
              <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="10" width="36" height="28" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="20" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 34l10-9 7 6 6-5 9 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
              <p><strong>방 사진을 올려 주세요</strong><br><span class="muted">여기로 끌어다 놓아도 돼요</span></p>
              <div class="btn-row">
                <label class="btn" for="photo-in">사진 고르기</label>
                <button class="btn ghost" type="button" id="sample">예시 방으로 해보기</button>
              </div>
            </div>
            <img class="room" id="room" alt="내가 올린 방 사진" hidden>
            <canvas class="lightcv" id="scene" aria-hidden="true"></canvas>
            <div class="placed" id="placed"></div>
          </div>
          <input type="file" id="photo-in" accept="image/*" hidden>
          <div class="try-bar" id="bar" hidden>
            <label class="btn ghost small" for="photo-in">사진 바꾸기</label>
            <button class="chip" type="button" id="light-btn" aria-pressed="${tryState.on}">불 켜기</button>
            <label class="range">방 밝기 <input type="range" id="dim-in" min="0" max="75" value="${Math.round((1 - tryState.dim) * 100) - 25}" aria-label="방 밝기"></label>
            <span class="spacer"></span>
            <button class="btn small" type="button" id="save">이미지로 저장</button>
          </div>
        </div>
        <aside class="try-side">
          <h2>조명 고르기</h2>
          <div class="pick-list" id="picks">${list.map((l, i) => `
            <button class="pick" type="button" data-pick="${i}" aria-label="${esc(l.name)} 놓기">
              <span class="pick-img"><img src="${l.on}" alt=""></span><span>${esc(l.name)}</span>
            </button>`).join('')}
          </div>
          <div class="sel-tools" id="tools" hidden>
            <div class="sel-name" id="sel-name"></div>
            <label class="range">크기 <input type="range" id="size-in" min="5" max="95" aria-label="크기"></label>
            <div class="btn-row">
              <button class="chip" type="button" data-act="auto">다른 자리 추천</button>
              <button class="chip" type="button" data-act="flip">좌우 뒤집기</button>
              <button class="chip" type="button" data-act="front">맨 앞으로</button>
              <button class="chip" type="button" data-act="del">빼기</button>
            </div>
            <a class="sel-link" id="sel-link" hidden>이 조명 보러 가기</a>
          </div>
          <p class="tip">조명은 끌어서 옮기고, 모서리 점을 당기거나 두 손가락·마우스 휠로 크기를 바꿔요. 키보드로는 방향키로 옮기고 +, − 로 크기, Delete 로 뺄 수 있어요.</p>
        </aside>
      </div>
    </div>`;
  }

  function bindTry() {
    const stage = document.getElementById('stage');
    const room = document.getElementById('room');
    const placed = document.getElementById('placed');
    const scene = document.getElementById('scene');
    const input = document.getElementById('photo-in');
    const list = catalog();
    const S = tryState;

    function loadPhoto(src) {
      room.onload = () => {
        S.photo = src; S.natural = [room.naturalWidth, room.naturalHeight];
        S.room = analyzeRoom(room);
        S.items.forEach((it, i) => place(it, i));
        stage.style.aspectRatio = `${room.naturalWidth} / ${room.naturalHeight}`;
        stage.classList.add('has-photo'); room.hidden = false;
        document.getElementById('bar').hidden = false;
        if (!S.items.length) addLamp(0);
        render();
      };
      room.onerror = () => toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.');
      room.src = src;
    }
    function openFile(file) {
      if (!file || !/^image\//.test(file.type)) return toast('사진 파일을 골라 주세요');
      if (S.photo && S.photo.startsWith('blob:')) URL.revokeObjectURL(S.photo);
      loadPhoto(URL.createObjectURL(file));
    }

    // 세워 두는 조명은 바닥선에 밑면을 맞추고, 매다는 조명은 위쪽에 둠
    const standing = (l) => l.photo || l.y > .5;
    function place(it, n, from = 0) {
      const spots = (S.room && S.room.spots) || [.5, .3, .7, .18, .82].map((x) => ({ x, floor: .86 }));
      const used = S.items.filter((o) => o !== it).map((o) => o.x);
      let k = -1;
      for (let j = 0; j < spots.length; j++) {
        const i = (from + j) % spots.length;
        if (used.every((u) => Math.abs(u - spots[i].x) > .14)) { k = i; break; }
      }
      if (k < 0) k = from % spots.length;
      const sp = spots[k];
      it.spot = k; it.x = sp.x;
      if (standing(it.l)) {
        // 앉는 자리가 아래쪽일수록(가까울수록) 조금 크게
        it.h = Math.min(.5, it.l.h * (.75 + (sp.floor - .55) * 1.3));
        it.y = sp.floor - it.h / 2;
      } else { it.h = it.l.h; it.y = it.l.y; }
    }
    function addLamp(i) {
      const it = { key: ++S.seq, l: list[i], x: .5, y: list[i].y, h: list[i].h, flip: false };
      place(it, S.items.length);
      S.items.push(it);
      S.sel = S.items.length - 1;
    }

    function render() {
      stage.classList.toggle('lights-on', S.on);
      const W = stage.clientWidth, H = stage.clientHeight;
      placed.innerHTML = S.items.map((it, i) => `
        <div class="pl${i === S.sel ? ' sel' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(it.l.name)}, 끌어서 옮기기"
          style="left:${it.x * 100}%;top:${it.y * 100}%;height:${it.h * 100}%;aspect-ratio:${it.l.aspect}">
          ${standing(it.l) ? '<span class="shadow" aria-hidden="true"></span>' : ''}
          <img src="${S.on ? it.l.on : it.l.off}" alt="" draggable="false" class="${it.l.photo ? 'photo' : ''}" style="${it.flip ? 'transform:scaleX(-1);' : ''}${S.room ? `filter:${S.on ? S.room.toneOn : S.room.tone}` : ''}">
          <span class="rh" data-rh aria-hidden="true"></span>
        </div>`).join('');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      scene.width = Math.round(W * dpr); scene.height = Math.round(H * dpr);
      if (room.complete && room.naturalWidth) paintScene(scene.getContext('2d'), scene.width, scene.height, room, S);
      const t = document.getElementById('tools');
      const it = S.items[S.sel];
      t.hidden = !it;
      if (it) {
        document.getElementById('sel-name').textContent = it.l.name;
        document.getElementById('size-in').value = Math.round(it.h * 100);
        const a = document.getElementById('sel-link');
        a.hidden = !it.l.product;
        if (it.l.product) a.href = `#/product/${it.l.product}`;
      }
      document.getElementById('light-btn').setAttribute('aria-pressed', String(S.on));
      document.getElementById('light-btn').textContent = S.on ? '불 끄기' : '불 켜기';
    }

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    function focusSel() { const el = placed.querySelector('.pl.sel'); if (el) el.focus({ preventScroll: true }); }

    // 끌어서 옮기기 · 모서리로 크기 · 두 손가락으로 크기
    const pointers = new Map();
    let drag = null;
    placed.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.pl');
      if (!el) return;
      e.preventDefault();
      const i = +el.dataset.i;
      if (S.sel !== i) { S.sel = i; render(); }
      const it = S.items[i];
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      placed.setPointerCapture(e.pointerId);
      const r = stage.getBoundingClientRect();
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        drag = { mode: 'pinch', it, d0: Math.hypot(a[0] - b[0], a[1] - b[1]), h0: it.h };
      } else if (e.target.closest('[data-rh]')) {
        const cx = r.left + it.x * r.width, cy = r.top + it.y * r.height;
        drag = { mode: 'size', it, cx, cy, d0: Math.hypot(e.clientX - cx, e.clientY - cy), h0: it.h };
      } else {
        drag = { mode: 'move', it, sx: e.clientX, sy: e.clientY, x0: it.x, y0: it.y, r };
      }
    });
    placed.addEventListener('pointermove', (e) => {
      if (!drag || !pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const it = drag.it;
      if (drag.mode === 'pinch' && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        it.h = clamp(drag.h0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (drag.d0 || 1), .05, .95);
      } else if (drag.mode === 'size') {
        it.h = clamp(drag.h0 * Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) / (drag.d0 || 1), .05, .95);
      } else if (drag.mode === 'move') {
        it.x = clamp(drag.x0 + (e.clientX - drag.sx) / drag.r.width, 0, 1);
        it.y = clamp(drag.y0 + (e.clientY - drag.sy) / drag.r.height, 0, 1);
      }
      render();
    });
    const end = (e) => { pointers.delete(e.pointerId); if (!pointers.size) { drag = null; focusSel(); } };
    placed.addEventListener('pointerup', end);
    placed.addEventListener('pointercancel', end);
    placed.addEventListener('wheel', (e) => {
      const el = e.target.closest('.pl');
      if (!el) return;
      e.preventDefault();
      const it = S.items[+el.dataset.i];
      S.sel = +el.dataset.i;
      it.h = clamp(it.h * (e.deltaY < 0 ? 1.06 : 1 / 1.06), .05, .95);
      render();
    }, { passive: false });
    stage.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.pl') && S.sel !== -1 && stage.classList.contains('has-photo')) { S.sel = -1; render(); }
    });
    placed.addEventListener('keydown', (e) => {
      const it = S.items[S.sel];
      if (!it) return;
      const step = e.shiftKey ? .05 : .01;
      const k = e.key;
      if (k === 'ArrowLeft') it.x = clamp(it.x - step, 0, 1);
      else if (k === 'ArrowRight') it.x = clamp(it.x + step, 0, 1);
      else if (k === 'ArrowUp') it.y = clamp(it.y - step, 0, 1);
      else if (k === 'ArrowDown') it.y = clamp(it.y + step, 0, 1);
      else if (k === '+' || k === '=') it.h = clamp(it.h * 1.06, .05, .95);
      else if (k === '-' || k === '_') it.h = clamp(it.h / 1.06, .05, .95);
      else if (k === 'Delete' || k === 'Backspace') { S.items.splice(S.sel, 1); S.sel = S.items.length - 1; }
      else return;
      e.preventDefault(); render(); focusSel();
    });
    placed.addEventListener('focusin', (e) => {
      const el = e.target.closest('.pl');
      if (el && +el.dataset.i !== S.sel) { S.sel = +el.dataset.i; render(); focusSel(); }
    });

    document.getElementById('picks').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      if (!S.photo) return toast('먼저 방 사진을 올려 주세요');
      addLamp(+b.dataset.pick); render(); focusSel();
    });
    document.getElementById('tools').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      const it = S.items[S.sel];
      if (!act || !it) return;
      if (act === 'auto') place(it, S.sel, (it.spot ?? -1) + 1);
      if (act === 'flip') it.flip = !it.flip;
      if (act === 'front') { S.items.splice(S.sel, 1); S.items.push(it); S.sel = S.items.length - 1; }
      if (act === 'del') { S.items.splice(S.sel, 1); S.sel = S.items.length - 1; }
      render();
    });
    document.getElementById('size-in').addEventListener('input', (e) => {
      const it = S.items[S.sel]; if (it) { it.h = e.target.value / 100; render(); }
    });
    document.getElementById('light-btn').addEventListener('click', () => { S.on = !S.on; render(); });
    document.getElementById('dim-in').addEventListener('input', (e) => { S.dim = 1 - (+e.target.value + 25) / 100; render(); });
    document.getElementById('sample').addEventListener('click', () => loadPhoto(SAMPLE_ROOM));
    input.addEventListener('change', () => { openFile(input.files[0]); input.value = ''; });
    stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('over'); });
    stage.addEventListener('dragleave', () => stage.classList.remove('over'));
    stage.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('over'); openFile(e.dataTransfer.files[0]); });
    document.getElementById('save').addEventListener('click', () => saveImage().catch(() =>
      toast('이 화면에서는 저장할 수 없어요. 화면을 캡처해 주세요.')));
    new ResizeObserver(() => { if (S.photo) render(); }).observe(stage);

    if (S.photo) loadPhoto(S.photo);
  }

  const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });

  // 방 사진 위에 조명 빛을 그림.
  // 1) 방은 조명에서 멀어질수록 어두워지고(곱하기), 2) 입구 바로 위로 둥글고 환한 빛이 번짐(스크린)
  function paintScene(g, W, H, photo, S) {
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.drawImage(photo, 0, 0, W, H);
    if (!S.on || !S.items.length) return;
    const lamps = S.items.map((it) => {
      const hpx = it.h * H, wpx = hpx * it.l.aspect;
      return { it, hpx, wpx, cx: it.x * W + (it.l.lx - .5) * wpx * (it.flip ? -1 : 1), cy: it.y * H + (it.l.ly - .5) * hpx };
    });
    const d = S.dim;
    if (d > .01) {
      const lm = document.createElement('canvas'); lm.width = W; lm.height = H;
      const m = lm.getContext('2d');
      m.fillStyle = `rgb(${Math.round(255 * (1 - d))},${Math.round(247 * (1 - d))},${Math.round(236 * (1 - d))})`;
      m.fillRect(0, 0, W, H);
      m.globalCompositeOperation = 'lighter';
      for (const L of lamps) {
        const r = L.hpx * 2.1;
        const rg = m.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, r);
        rg.addColorStop(0, `rgba(255,232,196,${d})`); rg.addColorStop(.35, `rgba(255,226,186,${d * .62})`);
        rg.addColorStop(.7, `rgba(255,220,180,${d * .2})`); rg.addColorStop(1, 'rgba(255,220,180,0)');
        m.fillStyle = rg; m.fillRect(L.cx - r, L.cy - r, r * 2, r * 2);
      }
      g.globalCompositeOperation = 'multiply';
      g.drawImage(lm, 0, 0);
    }
    g.globalCompositeOperation = 'screen';
    for (const L of lamps) {
      const wr = L.hpx * 1.4;
      const w = g.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, wr);
      w.addColorStop(0, 'rgba(255,226,186,.22)'); w.addColorStop(1, 'rgba(255,226,186,0)');
      g.fillStyle = w; g.fillRect(L.cx - wr, L.cy - wr, wr * 2, wr * 2);
      if (L.it.l.photo) {
        // 입구 폭만 한 둥근 빛: 가운데는 하얗고 바깥으로 갈수록 따뜻하게
        const r = L.wpx * .95, y = L.cy + L.wpx * .04;
        const h = g.createRadialGradient(L.cx, y, 0, L.cx, y, r);
        h.addColorStop(0, 'rgba(255,253,246,1)'); h.addColorStop(.3, 'rgba(255,250,236,.95)');
        h.addColorStop(.5, 'rgba(255,238,208,.5)'); h.addColorStop(.75, 'rgba(255,224,182,.16)'); h.addColorStop(1, 'rgba(255,220,180,0)');
        g.fillStyle = h; g.fillRect(L.cx - r, y - r, r * 2, r * 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  // 보이는 그대로 한 장의 이미지로 합쳐 저장
  async function saveImage() {
    const S = tryState;
    const [nw, nh] = S.natural;
    const k = Math.min(1, 2400 / Math.max(nw, nh));
    const W = Math.round(nw * k), H = Math.round(nh * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    paintScene(g, W, H, await loadImg(S.photo), S);
    for (const it of S.items) {
      const im = await loadImg(S.on ? it.l.on : it.l.off);
      const hpx = it.h * H, wpx = hpx * it.l.aspect;
      if (it.l.photo || it.l.y > .5) {
        g.save(); g.translate(it.x * W, it.y * H + hpx * .49); g.scale(1, .16);
        const sh = g.createRadialGradient(0, 0, 0, 0, 0, wpx * .62);
        sh.addColorStop(0, 'rgba(30,20,10,.5)'); sh.addColorStop(1, 'rgba(30,20,10,0)');
        g.fillStyle = sh; g.fillRect(-wpx, -wpx, wpx * 2, wpx * 2); g.restore();
      }
      g.save(); g.translate(it.x * W, it.y * H); if (it.flip) g.scale(-1, 1);
      if (S.room && S.room.tone !== 'none') g.filter = S.on ? S.room.toneOn : S.room.tone;
      g.drawImage(im, -wpx / 2, -hpx / 2, wpx, hpx); g.restore();
    }
    const blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/jpeg', .92));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'sunfleck-my-room.jpg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('이미지를 저장했어요');
  }

  const filterState = { brand: 'all', cat: 'all', handmade: false, sort: 'new' };

  function pageShop(params) {
    filterState.cat = params.get('cat') || 'all';
    filterState.brand = params.get('brand') || 'all';
    return `<h1 class="page-title">전체 조명</h1>
      <div class="filters" id="filters"></div>
      <div class="product-grid" id="grid"></div>`;
  }

  function renderShop() {
    const f = filterState;
    const chip = (group, val, label) =>
      `<button class="chip" data-${group}="${esc(val)}" aria-pressed="${f[group] === val}">${esc(label)}</button>`;
    let list = PRODUCTS.filter((p) =>
      (f.brand === 'all' || p.brand === f.brand) &&
      (f.cat === 'all' || p.category === f.cat) &&
      (!f.handmade || p.handmade));
    if (f.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
    if (f.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);

    document.getElementById('filters').innerHTML = `
      <div class="chips">${chip('cat', 'all', '전체')}${CATEGORIES.map((c) => chip('cat', c.id, c.name)).join('')}</div>
      <div class="chips">${chip('brand', 'all', '모든 브랜드')}${BRANDS.map((b) => chip('brand', b.id, b.name)).join('')}</div>
      <button class="chip" data-handmade aria-pressed="${f.handmade}">직접 만든 도자기 조명만</button>
      <span class="spacer"></span>
      <span class="count">${list.length}개</span>
      <select id="sort" aria-label="정렬">
        <option value="new"${f.sort === 'new' ? ' selected' : ''}>기본순</option>
        <option value="low"${f.sort === 'low' ? ' selected' : ''}>낮은 가격순</option>
        <option value="high"${f.sort === 'high' ? ' selected' : ''}>높은 가격순</option>
      </select>`;
    document.getElementById('grid').innerHTML = list.length
      ? list.map(productCard).join('')
      : `<p class="empty" style="grid-column:1/-1">조건에 맞는 조명이 아직 없어요.</p>`;
  }

  function bindShop() {
    const box = document.getElementById('filters');
    box.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      if ('cat' in btn.dataset) filterState.cat = btn.dataset.cat;
      else if ('brand' in btn.dataset) filterState.brand = btn.dataset.brand;
      else if ('handmade' in btn.dataset) filterState.handmade = !filterState.handmade;
      renderShop();
    });
    box.addEventListener('change', (e) => {
      if (e.target.id === 'sort') { filterState.sort = e.target.value; renderShop(); }
    });
    renderShop();
  }

  function pageBrand(id) {
    const b = brandOf(id);
    if (!b) return pageNotFound();
    const list = PRODUCTS.filter((p) => p.brand === b.id);
    return `
      <div class="brand-hero">
        <div class="art thumb">${list[0] ? visual(list[0]) : lampSVG('cup')}</div>
        <div>
          <span class="tag">${b.type === 'atelier' ? '직접 제작 · 도자기 조명' : '입점 브랜드'}</span>
          <h1>${esc(b.nameEn)} <small class="muted">${esc(b.name)}</small></h1>
          <p>${esc(b.description)}</p>
        </div>
      </div>
      <section>
        <div class="section-head"><h2>${esc(b.name)}의 조명</h2><span class="count">${list.length}개</span></div>
        <div class="product-grid">${list.map(productCard).join('') || '<p class="muted">곧 소개할게요.</p>'}</div>
      </section>`;
  }

  function pageBrands() {
    const ateliers = BRANDS.filter((b) => b.type === 'atelier');
    const partners = BRANDS.filter((b) => b.type === 'partner');
    return `<h1 class="page-title">브랜드</h1>
      <p class="muted">직접 빚는 도자기 조명과, 함께 고른 조명 브랜드를 소개합니다.</p>
      <section>
        <div class="section-head"><h2>직접 만드는 브랜드</h2></div>
        <div class="brand-grid">${ateliers.map(brandCard).join('')}</div>
      </section>
      <section>
        <div class="section-head"><h2>입점 브랜드</h2></div>
        ${partners.length ? `<div class="brand-grid">${partners.map(brandCard).join('')}</div><section>${partnerCTA()}</section>` : partnerCTA()}
      </section>`;
  }

  function pageProduct(id) {
    const p = productOf(id);
    if (!p) return pageNotFound();
    const b = brandOf(p.brand);
    const c = catOf(p.category);
    const rows = [
      ['브랜드', b ? `<a href="#/brand/${esc(b.id)}">${esc(b.name)}</a>` : ''],
      ['종류', esc(c ? c.name : '')],
      ['소재', esc(p.material)],
      ['크기', esc(p.size)],
      ['소켓', esc(p.socket)],
      ['전구', esc(p.bulb)],
      ['제작', p.madeToOrder ? `주문 후 제작 · ${esc(p.madeToOrder)} 소요` : '재고 상품 · 바로 발송'],
    ].filter(([, v]) => v);
    const related = PRODUCTS.filter((x) => x.brand === p.brand && x.id !== p.id).slice(0, 4);
    return `
      <div class="breadcrumb"><a href="#/shop">전체 조명</a> / ${b ? `<a href="#/brand/${esc(b.id)}">${esc(b.name)}</a> / ` : ''}${esc(p.name)}</div>
      <div class="detail">
        <div class="gallery thumb">${visual(p)}</div>
        <div>
          ${p.handmade ? '<span class="tag">직접 만든 도자기 조명</span>' : ''}
          <h1>${esc(p.name)}</h1>
          <p class="price">${won(p.price)}</p>
          <p>${esc(p.description)}</p>
          <table class="specs"><tbody>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>
          ${p.handmade ? `<div class="note">하나씩 손으로 빚고 가마에서 구워, 유약의 흐름과 색, 형태가 사진과 조금씩 다를 수 있습니다. 이것은 불량이 아닌 수작업 도자기의 개성입니다.</div>` : ''}
          <div class="buy">
            <div class="qty" aria-label="수량">
              <button type="button" data-q="-1" aria-label="수량 줄이기">−</button>
              <span id="qty">1</span>
              <button type="button" data-q="1" aria-label="수량 늘리기">+</button>
            </div>
            <button class="btn" id="add" type="button">장바구니에 담기</button>
          </div>
        </div>
      </div>
      ${related.length ? `<section><div class="section-head"><h2>${esc(b ? b.name : '')}의 다른 조명</h2></div>
        <div class="product-grid">${related.map(productCard).join('')}</div></section>` : ''}`;
  }

  function bindProduct(id) {
    let qty = 1;
    const out = document.getElementById('qty');
    document.querySelector('.qty').addEventListener('click', (e) => {
      const d = Number(e.target.dataset.q || 0);
      qty = Math.max(1, Math.min(99, qty + d));
      out.textContent = qty;
    });
    document.getElementById('add').addEventListener('click', () => {
      cart.add(id, qty);
      toast('장바구니에 담았어요');
    });
  }

  function pageCart() {
    const lines = cart.lines();
    if (!lines.length) {
      return `<h1 class="page-title">장바구니</h1>
        <div class="empty"><p>장바구니가 비어 있어요.</p><a class="btn" href="#/shop">조명 둘러보기</a></div>`;
    }
    const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    const shipping = subtotal >= SHOP.freeShippingOver ? 0 : SHOP.shippingFee;
    const madeToOrder = lines.some((l) => l.p.madeToOrder);
    return `<h1 class="page-title">장바구니</h1>
      <div class="cart">
        <div>${lines.map(({ p, qty }) => `
          <div class="cart-item">
            <div class="thumb">${visual(p)}</div>
            <div>
              <a href="#/product/${esc(p.id)}">${esc(p.name)}</a>
              <div class="muted" style="font-size:13px">${esc(brandOf(p.brand)?.name)}${p.madeToOrder ? ` · 주문 제작 ${esc(p.madeToOrder)}` : ''}</div>
              <div class="qty" style="margin-top:8px" data-id="${esc(p.id)}">
                <button type="button" data-q="-1" aria-label="수량 줄이기">−</button><span>${qty}</span><button type="button" data-q="1" aria-label="수량 늘리기">+</button>
              </div>
            </div>
            <div style="text-align:right">
              <div><strong>${won(p.price * qty)}</strong></div>
              <button class="link-btn" type="button" data-remove="${esc(p.id)}">삭제</button>
            </div>
          </div>`).join('')}
        </div>
        <aside class="summary">
          <div class="row"><span>상품 금액</span><span>${won(subtotal)}</span></div>
          <div class="row"><span>배송비</span><span>${shipping ? won(shipping) : '무료'}</span></div>
          ${shipping ? `<p class="muted" style="font-size:13px;margin:4px 0">${won(SHOP.freeShippingOver - subtotal)} 더 담으면 무료 배송</p>` : ''}
          <div class="row total"><span>합계</span><span>${won(subtotal + shipping)}</span></div>
          ${madeToOrder ? '<p class="muted" style="font-size:13px">주문 제작 상품이 있어, 가장 오래 걸리는 상품에 맞춰 함께 발송됩니다.</p>' : ''}
          <button class="btn" id="checkout" type="button">주문하기</button>
        </aside>
      </div>`;
  }

  function bindCart() {
    $app.addEventListener('click', onCartClick);
  }
  function onCartClick(e) {
    const rm = e.target.closest('[data-remove]');
    if (rm) { cart.set(rm.dataset.remove, 0); return route(); }
    const q = e.target.closest('.qty[data-id] [data-q]');
    if (q) {
      const id = q.parentElement.dataset.id;
      cart.set(id, (cart.read()[id] || 0) + Number(q.dataset.q));
      return route();
    }
    if (e.target.id === 'checkout') {
      // 결제 연동 전: 주문 내용을 메일로 보내도록 연결
      const lines = cart.lines();
      const body = lines.map((l) => `- ${l.p.name} × ${l.qty} (${won(l.p.price * l.qty)})`).join('\n');
      location.href = `mailto:${SHOP.contactEmail}?subject=${encodeURIComponent('[주문 문의]')}&body=${encodeURIComponent('주문하고 싶은 조명\n' + body + '\n\n이름:\n연락처:\n주소:')}`;
    }
  }

  function pageAbout() {
    return `<div class="prose story">
      <h1 class="page-title">세상에 하나뿐인 조명,<br>열심히 빚어 반으로 나눠요</h1>
      <p>햇살이 나뭇잎 사이로 떨어져 바닥에 맺히는 작은 빛 조각을 <em>sunfleck</em>이라고 부릅니다. 잠깐이지만, 보고 있으면 마음이 놓이는 빛이에요. 저희는 그런 빛을 손으로 빚습니다.</p>
      <h2>세상에 하나뿐인 조명</h2>
      <p>틀로 찍어 내지 않습니다. 흙을 고르고, 손으로 한 바퀴씩 쌓아 올리고, 손끝으로 결을 다듬습니다. 같은 사람이 같은 마음으로 빚어도 똑같은 조명은 두 번 나오지 않아요. 그래서 이 조명은 처음부터 세상에 하나뿐입니다.</p>
      <h2>그 하나를, 반으로</h2>
      <p>그렇게 열심히 빚은 하나를 저희는 반으로 나눕니다. 아깝지 않냐고요? 나누어야 비로소 완성되는 조명이거든요. 반쪽은 내 곁에 두고, 반쪽은 소중한 사람에게 건네 주세요.</p>
      <h2>하나만으로도 온전한 조명</h2>
      <p>나눈 자리까지 매끈하게 다듬어, 반쪽 하나가 그대로 온전한 조명이 됩니다. 그래도 둘은 한 흙, 한 손, 한 가마에서 태어난 짝이에요. 언젠가 다시 만나 나란히 두는 날, 두 개의 빛은 원래의 하나로 돌아갑니다.</p>
      <h2>멀리 있어도, 같은 빛의 반쪽</h2>
      <p>저녁에 불을 켜면 내 방을 비추는 빛의 나머지 반이 그 사람의 방에도 있을 거예요. 매일 연락하지 못해도, 하나였던 빛을 서로 나눠 갖고 있다는 것. 저희가 선물하고 싶은 건 조명보다 그 마음이에요.</p>
      <h2>만드는 사람들</h2>
      <p>도자기 조명 브랜드 <strong>CYAN(시안)</strong>과 <strong>KINYOMIN(킨요민)</strong>이 직접 흙을 고르고, 빚고, 굽고, 나눕니다. 손으로 하는 일이라 한 번에 많이 만들지 못해요. 그래서 조각마다 모양과 결이 조금씩 다릅니다.</p>
      <blockquote>빛은 나누어도 줄어들지 않아요.<br>두 곳이 밝아질 뿐이에요.</blockquote>
      <h2>주문과 배송</h2>
      <p>주문 후 빚기 시작하며, 상품마다 표시된 기간이 걸립니다. 도자기는 깨지기 쉬워 꼼꼼히 포장해 보내 드립니다.</p>
      ${partnerCTA()}
    </div>`;
  }

  function pageNotFound() {
    return `<div class="empty"><h1 class="page-title">페이지를 찾을 수 없어요</h1><a class="btn" href="#/">처음으로</a></div>`;
  }

  function footer() {
    return `<footer class="foot">
      <a href="#/">${esc(SHOP.name)}</a>
      <a href="#/about">소개</a>
      <a href="#/brands">브랜드</a>
      <a href="mailto:${esc(SHOP.contactEmail)}">${esc(SHOP.contactEmail)}</a>
      <span>© ${new Date().getFullYear()}</span>
    </footer>`;
  }

  /* ---------- router ---------- */
  function route() {
    $app.removeEventListener('click', onCartClick);
    const hash = location.hash.replace(/^#/, '') || '/';
    const [path, query] = hash.split('?');
    const params = new URLSearchParams(query || '');
    const parts = path.split('/').filter(Boolean);
    let html, after, title = SHOP.name;

    switch (parts[0]) {
      case undefined: html = pageHome(); after = bindHome; break;
      case 'shop': html = pageShop(params); after = bindShop; title = '전체 조명'; break;
      case 'brands': html = pageBrands(); title = '브랜드'; break;
      case 'brand': html = pageBrand(parts[1]); title = brandOf(parts[1])?.name || title; break;
      case 'product': html = pageProduct(parts[1]); after = () => productOf(parts[1]) && bindProduct(parts[1]); title = productOf(parts[1])?.name || title; break;
      case 'cart': html = pageCart(); after = bindCart; title = '장바구니'; break;
      case 'about': html = pageAbout(); title = '소개'; break;
      case 'try': html = pageTry(); after = bindTry; title = '우리 집에 놓아보기'; break;
      default: html = pageNotFound();
    }
    const home = parts[0] === undefined;
    document.body.classList.toggle('is-home', home);
    if (!home) document.body.classList.remove('lit');
    $app.innerHTML = home ? html : `<div class="page">${html}</div>${footer()}`;
    if (after) after();
    document.title = title === SHOP.name ? `${SHOP.name} — ${SHOP.tagline}` : `${title} · ${SHOP.name}`;
  }

  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  window.addEventListener('storage', (e) => { if (e.key === CART_KEY) updateBadge(); });

  renderDrawer();
  updateBadge();
  route();
})();
