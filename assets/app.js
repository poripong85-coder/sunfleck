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
  // 분홍빛 마블 무늬
  const STREAKS = `
    <path d="M24,118 C60,132 74,104 104,128 S150,150 180,118" stroke="#eab1ae" stroke-width="7" opacity=".45"/>
    <path d="M30,104 C58,116 80,98 110,112 S154,124 176,104" stroke="#d98a8f" stroke-width="1.6" opacity=".55"/>
    <path d="M40,160 C70,150 84,184 112,170 S140,150 160,168" stroke="#eab1ae" stroke-width="5" opacity=".4"/>
    <path d="M52,182 C76,176 90,200 118,192 S140,176 150,190" stroke="#cf7d84" stroke-width="1.2" opacity=".5"/>
    <path d="M44,238 C70,226 96,252 124,236 S146,230 158,244" stroke="#eab1ae" stroke-width="6" opacity=".4"/>
    <path d="M46,252 C80,246 100,262 156,254" stroke="#d98a8f" stroke-width="1.3" opacity=".5"/>`;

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

  // 한 덩어리 몸체 + 무늬 + 안쪽이 따뜻해지는 층
  const body = (n, d) => `
    <clipPath id="b${n}"><path d="${d}"/></clipPath>
    <g filter="url(#cut${n})"><path d="${d}" fill="#f8f3eb"/></g>
    <g clip-path="url(#b${n})" fill="none" stroke-linecap="round">${STREAKS}</g>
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
    const n = cart.lines().reduce((s, l) => s + l.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = n; });
    menuBtn.classList.toggle('has-items', n > 0);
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
    document.getElementById('drawer-list').innerHTML = BRANDS.map((b) => {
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

  /* ---------- 첫 화면: 글 없이, 조명과 스위치만 ---------- */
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
      </section>`;
  }

  function setLit(on) {
    lit = on;
    document.body.classList.toggle('lit', on);
    const sw = document.querySelector('.switch');
    if (sw) sw.setAttribute('aria-pressed', String(on));
  }

  function bindHome() {
    document.querySelector('.switch').addEventListener('click', () => setLit(!lit));
    document.querySelector('.hero-lamp').addEventListener('click', () => setLit(!lit));
    setLit(lit);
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
