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

  /* ---------- 크레용 그림 (사진이 없을 때) ---------- */
  let svgSeq = 0;

  // 공통 정의: 노란 빛 구름, 크레용 번짐, 거친 선
  function defs(n) {
    return `<defs>
      <radialGradient id="py${n}" cx="45%" cy="42%" r="60%">
        <stop offset="0" stop-color="#fff9dc"/><stop offset=".55" stop-color="#ffeaa0"/>
        <stop offset="1" stop-color="#ffd970" stop-opacity=".7"/></radialGradient>
      <radialGradient id="jw${n}" cx="42%" cy="48%" r="65%">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fffaf2"/>
        <stop offset="1" stop-color="#f6e9dc"/></radialGradient>
      <filter id="fz${n}" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="${n}" result="t"/>
        <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="b"/>
        <feDisplacementMap in="b" in2="t" scale="9"/></filter>
      <filter id="rg${n}" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${n + 3}"/>
        <feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>
      <filter id="sf${n}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>`;
  }

  // 몽글몽글한 빛 구름
  const puff = (n, cx, cy, r, d = 0) => {
    // 동그라미 몇 개를 겹쳐 구름처럼
    const bumps = [[0, 0, 1], [-.55, .18, .62], [.55, .12, .66], [-.2, -.5, .6], [.3, -.42, .55]]
      .map(([dx, dy, k]) => `<circle cx="${(cx + dx * r).toFixed(1)}" cy="${(cy + dy * r).toFixed(1)}" r="${(r * k).toFixed(1)}"/>`).join('');
    return `<g class="puff" style="animation-delay:${d}s;transform-origin:${cx}px ${cy}px">
      <circle cx="${cx}" cy="${cy}" r="${r * 1.45}" fill="#ffe8a0" opacity=".28" filter="url(#sf${n})"/>
      <g fill="url(#py${n})" opacity=".82" filter="url(#fz${n})">${bumps}</g></g>`;
  };

  // 손으로 그린 별 (다섯 꼭지 / 네 꼭지 반짝이)
  function star(n, cx, cy, r, color, rot = 0, four = false, d = 0) {
    const pts = [];
    const k = four ? 4 : 5, inner = four ? .28 : .45;
    for (let i = 0; i < k * 2; i++) {
      const a = (Math.PI / k) * i - Math.PI / 2;
      const rr = i % 2 ? r * inner : r;
      pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`);
    }
    return `<path class="twinkle" style="animation-delay:${d}s" d="M${pts.join(' L')} Z" fill="none" stroke="${color}"
      stroke-width="${Math.max(1.4, r / 7).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"
      transform="rotate(${rot} ${cx} ${cy})" filter="url(#rg${n})"/>`;
  }

  const MOONJAR = 'M85 35 C 87 39, 89 43, 87 48 C 53 55, 27 80, 26 110 C 25 140, 48 163, 74 171 C 76 175, 78 179, 79 184 L121 184 C 122 179, 124 175, 126 171 C 152 163, 175 140, 174 110 C 173 80, 147 55, 113 48 C 111 43, 113 39, 115 35 Z';

  function moonjar(n, puffs = true) {
    return `
      ${puffs ? puff(n, 100, 22, 10, 0) + puff(n, 90, 4, 6, .6) : ''}
      <ellipse cx="100" cy="188" rx="54" ry="5" fill="rgba(110,25,10,.25)" filter="url(#sf${n})"/>
      <g filter="url(#rg${n})">
        <path d="${MOONJAR}" fill="url(#jw${n})"/>
        <clipPath id="mc${n}"><path d="${MOONJAR}"/></clipPath>
        <g clip-path="url(#mc${n})">
          <ellipse cx="184" cy="118" rx="48" ry="92" fill="rgba(200,90,60,.16)" filter="url(#sf${n})"/>
          <ellipse cx="100" cy="102" rx="46" ry="40" fill="#fff1b8" opacity=".55" filter="url(#sf${n})"/>
        </g>
        <path d="M27 108 C 62 114, 138 114, 173 108" fill="none" stroke="rgba(200,120,90,.22)" stroke-width="1.2"/>
        <ellipse cx="100" cy="35" rx="16" ry="3.4" fill="#f3e3d2"/>
        <ellipse cx="100" cy="35.5" rx="12" ry="2" fill="#ffe27a"/>
      </g>
      <ellipse cx="58" cy="86" rx="5" ry="20" fill="#fff" opacity=".9" transform="rotate(22 58 86)" filter="url(#rg${n})"/>`;
  }

  function lampSVG(shape) {
    const n = ++svgSeq;
    const W = '#fffaf2', S = 'rgba(200,90,60,.16)', L = '#fff8ee';
    let body = '';
    switch (shape) {
      case 'moonjar':
        body = moonjar(n);
        break;
      case 'pendant':
        body = `${puff(n, 100, 156, 24, 0)}
          <g filter="url(#rg${n})">
            <path d="M100 0 L100 70" stroke="${L}" stroke-width="2" stroke-linecap="round"/>
            <rect x="94" y="64" width="12" height="12" rx="3" fill="${L}"/>
            <path d="M100 74 C 70 74 52 100 46 128 L 154 128 C 148 100 130 74 100 74 Z" fill="${W}"/>
            <path d="M100 74 C 118 74 140 96 154 128 L 130 128 C 126 104 114 84 100 74 Z" fill="${S}"/>
            <ellipse cx="100" cy="128" rx="54" ry="6" fill="#ffe27a"/></g>`;
        break;
      case 'table':
        body = `${puff(n, 100, 46, 24, 0)}${puff(n, 120, 22, 12, .9)}
          <ellipse cx="100" cy="186" rx="42" ry="5" fill="rgba(110,25,10,.25)" filter="url(#sf${n})"/>
          <g filter="url(#rg${n})">
            <path d="M70 56 L 130 56 L 146 100 L 54 100 Z" fill="${W}"/>
            <path d="M112 56 L 130 56 L 146 100 L 124 100 Z" fill="${S}"/>
            <ellipse cx="100" cy="100" rx="46" ry="5" fill="#ffe27a"/>
            <path d="M100 106 C 72 106 64 132 68 152 C 72 174 86 184 100 184 C 114 184 128 174 132 152 C 136 132 128 106 100 106 Z" fill="${W}"/>
            <path d="M100 106 C 122 108 136 130 132 152 C 128 174 114 184 100 184 C 116 174 122 152 118 130 C 116 118 110 110 100 106 Z" fill="${S}"/></g>`;
        break;
      case 'wall':
        body = `${puff(n, 100, 56, 22, 0)}${puff(n, 100, 26, 12, .7)}${puff(n, 100, 166, 16, 1.3)}
          <g filter="url(#rg${n})">
            <rect x="84" y="72" width="32" height="72" rx="16" fill="rgba(255,248,238,.5)"/>
            <path d="M68 86 C 68 140 84 150 100 150 C 116 150 132 140 132 86 Z" fill="${W}"/>
            <path d="M112 86 L 132 86 C 132 140 116 150 100 150 C 114 140 114 110 112 86 Z" fill="${S}"/>
            <ellipse cx="100" cy="86" rx="32" ry="5" fill="#ffe27a"/></g>`;
        break;
      case 'floor':
        body = `${puff(n, 100, 98, 18, 0)}
          <g filter="url(#rg${n})">
            <path d="M76 22 C 60 30 54 52 52 66 L 148 66 C 146 52 140 30 124 22 Z" fill="${W}"/>
            <path d="M108 22 L 124 22 C 140 30 146 52 148 66 L 128 66 C 126 48 120 32 108 22 Z" fill="${S}"/>
            <ellipse cx="100" cy="66" rx="48" ry="5" fill="#ffe27a"/>
            <path d="M100 70 L100 178 M100 176 L 72 194 M100 176 L 128 194 M100 176 L 100 196" stroke="${L}" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
        break;
    }
    return `<svg class="lamp" viewBox="0 0 200 200" role="img" aria-hidden="true">${defs(n)}${body}</svg>`;
  }

  // 첫 화면: 달항아리에서 피어오르는 빛 구름과 별
  function heroScene() {
    const n = ++svgSeq;
    const cream = '#fff8ee', yellow = '#ffe27a', pink = '#ffd3c4';
    return `<svg class="scene" viewBox="0 0 400 640" role="img" aria-label="흰 달항아리에서 노란 빛이 몽글몽글 피어오르는 그림">
      ${defs(n)}
      ${puff(n, 214, 90, 82, 0)}
      ${puff(n, 182, 228, 60, .8)}
      ${puff(n, 212, 334, 42, 1.6)}
      ${puff(n, 192, 408, 26, 2.3)}
      ${puff(n, 204, 454, 14, 3)}
      ${star(n, 180, 68, 22, cream, -8, false, 0)}
      ${star(n, 250, 116, 17, cream, 12, false, .7)}
      ${star(n, 222, 46, 11, '#fff', 0, true, 1.4)}
      ${star(n, 160, 220, 16, cream, 6, false, .4)}
      ${star(n, 208, 252, 12, cream, -14, false, 1.1)}
      ${star(n, 214, 326, 13, cream, 10, false, 1.8)}
      ${star(n, 192, 408, 8, cream, 0, false, .9)}
      ${star(n, 66, 124, 20, yellow, 15, false, .2)}
      ${star(n, 334, 200, 16, yellow, -10, true, 1.2)}
      ${star(n, 90, 306, 15, yellow, 8, false, 2)}
      ${star(n, 330, 338, 18, yellow, -6, false, .6)}
      ${star(n, 340, 54, 12, pink, 0, true, 1.7)}
      ${star(n, 46, 226, 10, pink, 0, true, 2.4)}
      ${star(n, 300, 274, 7, cream, 0, true, .3)}
      ${star(n, 112, 388, 9, pink, 0, true, 1.5)}
      <g transform="translate(70 404) scale(1.3)">${moonjar(n, false)}</g>
      <path d="M24 652 C 120 646, 280 648, 376 652" transform="translate(0 -12)" stroke="${cream}" stroke-width="2" fill="none" opacity=".55" filter="url(#rg${n})"/>
    </svg>`;
  }

  // 제목 옆 작은 별
  const doodleStar = () => {
    const n = ++svgSeq;
    return `<svg class="doodle-star" viewBox="0 0 40 40" aria-hidden="true">${defs(n)}${star(n, 20, 21, 14, '#ffe27a', 10)}</svg>`;
  };

  function visual(p) {
    return p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : lampSVG(p.shape || p.category);
  }

  /* ---------- cart ---------- */
  const cart = {
    read() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; } catch { return {}; } },
    write(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); updateBadge(); },
    add(id, qty) { const c = this.read(); c[id] = Math.min(99, (c[id] || 0) + qty); this.write(c); },
    set(id, qty) { const c = this.read(); if (qty <= 0) delete c[id]; else c[id] = Math.min(99, qty); this.write(c); },
    lines() {
      return Object.entries(this.read())
        .map(([id, qty]) => ({ p: productOf(id), qty }))
        .filter((l) => l.p);
    },
  };
  function updateBadge() {
    document.getElementById('cart-count').textContent = cart.lines().reduce((n, l) => n + l.qty, 0);
  }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- pieces ---------- */
  function productCard(p) {
    const b = brandOf(p.brand);
    return `<a class="product-card" href="#/product/${esc(p.id)}">
      <div class="thumb frame">${visual(p)}</div>
      <div class="meta">
        <div class="brand">${esc(b ? b.nameEn : '')}</div>
        <div class="name">${esc(p.name)}</div>
        <div class="price">${won(p.price)}</div>
      </div></a>`;
  }

  function brandCard(b) {
    return `<a class="brand-card" href="#/brand/${esc(b.id)}">
      <div class="frame">${lampSVG('moonjar')}</div>
      <div>
        <span class="tag">${b.type === 'atelier' ? '직접 제작' : '입점 브랜드'}</span>
        <h3>${esc(b.name)} <small class="muted">${esc(b.nameEn)}</small></h3>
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

  /* ---------- pages ---------- */
  function pageHome() {
    const ateliers = BRANDS.filter((b) => b.type === 'atelier');
    const featured = PRODUCTS.filter((p) => p.featured);
    return `
      <div class="hero">
        <div>
          <p class="eyebrow">조명만 파는 가게</p>
          <h1>흙으로 빚은<br><em>빛</em></h1>
          <p>조명만 다루는 가게입니다. ${ateliers.map((b) => esc(b.name)).join(', ')}의 도자기 조명은 작업실에서 직접 빚고 구워 만듭니다.</p>
          <div class="btn-row">
            <a class="btn" href="#/shop">조명 둘러보기</a>
            <a class="btn ghost" href="#/about">만드는 이야기</a>
          </div>
        </div>
        <div class="hero-art">${heroScene()}</div>
      </div>

      <section>
        <div class="section-head"><h2>아틀리에 컬렉션 ${doodleStar()}</h2><a href="#/brands">모든 브랜드</a></div>
        <div class="brand-grid">${ateliers.map(brandCard).join('')}</div>
      </section>

      <section>
        <div class="section-head"><h2>종류별로 보기</h2></div>
        <div class="cat-grid">${CATEGORIES.map((c) => `
          <a class="cat-tile frame" href="#/shop?cat=${c.id}">${lampSVG(c.id)}<div>${esc(c.name)}</div></a>`).join('')}
        </div>
      </section>

      <section>
        <div class="section-head"><h2>지금 소개하는 조명 ${doodleStar()}</h2><a href="#/shop">전체 보기</a></div>
        <div class="product-grid">${featured.map(productCard).join('')}</div>
      </section>

      <section>${partnerCTA()}</section>`;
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
        <div class="art frame">${lampSVG('moonjar')}</div>
        <div>
          <span class="tag">${b.type === 'atelier' ? '직접 제작 · 도자기 조명' : '입점 브랜드'}</span>
          <h1>${esc(b.name)} <small class="muted">${esc(b.nameEn)}</small></h1>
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
        <div class="gallery frame">${visual(p)}</div>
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
            <div class="thumb frame">${visual(p)}</div>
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
    const names = BRANDS.filter((b) => b.type === 'atelier').map((b) => esc(b.name)).join('과 ');
    return `<div class="prose">
      <h1 class="page-title">흙으로 빚은 빛</h1>
      <p>SUNFLECK은 조명만 다루는 가게입니다. 나뭇잎 사이로 떨어지는 햇빛 조각처럼, 공간에 오래 머무는 빛을 고릅니다.</p>
      <h2>직접 만드는 도자기 조명</h2>
      <p>${names}의 도자기 조명은 작업실에서 흙을 빚고, 말리고, 유약을 입혀 가마에서 구워 만듭니다. 그래서 같은 디자인도 하나하나 조금씩 다릅니다.</p>
      <h2>함께 고른 조명 브랜드</h2>
      <p>직접 만드는 조명과 잘 어울리는 브랜드를 천천히 들여오고 있습니다.</p>
      <h2>주문과 배송</h2>
      <p>주문 제작 상품은 주문 후 만들기 시작하며, 상품마다 표시된 기간이 걸립니다. 도자기는 깨지기 쉬워 꼼꼼히 포장해 보내 드립니다.</p>
      ${partnerCTA()}
    </div>`;
  }

  function pageNotFound() {
    return `<div class="empty"><h1 class="page-title">페이지를 찾을 수 없어요</h1><a class="btn" href="#/">처음으로</a></div>`;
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
      case undefined: html = pageHome(); break;
      case 'shop': html = pageShop(params); after = bindShop; title = '전체 조명'; break;
      case 'brands': html = pageBrands(); title = '브랜드'; break;
      case 'brand': html = pageBrand(parts[1]); title = brandOf(parts[1])?.name || title; break;
      case 'product': html = pageProduct(parts[1]); after = () => productOf(parts[1]) && bindProduct(parts[1]); title = productOf(parts[1])?.name || title; break;
      case 'cart': html = pageCart(); after = bindCart; title = '장바구니'; break;
      case 'about': html = pageAbout(); title = '소개'; break;
      default: html = pageNotFound();
    }
    $app.innerHTML = html;
    if (after) after();
    document.title = title === SHOP.name ? `${SHOP.name} — ${SHOP.tagline}` : `${title} · ${SHOP.name}`;
    document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + path));
  }

  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  window.addEventListener('storage', (e) => { if (e.key === CART_KEY) updateBadge(); });

  const mail = document.getElementById('footer-email');
  mail.textContent = SHOP.contactEmail; mail.href = 'mailto:' + SHOP.contactEmail;
  document.getElementById('year').textContent = new Date().getFullYear();
  updateBadge();
  route();
})();
