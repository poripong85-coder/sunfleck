/* 손님 화면(#home, #사람), 주문(#order-…), 작성지(#write-…), 함께하기(#join) */
{
  const $ = (s, el = document) => el.querySelector(s), app = $('#app');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const won = n => Number(n).toLocaleString('ko-KR') + '원';
  const img = n => `<div class="pic"><img src="images/${esc(n)}.webp" alt=""></div>`;
  /* 받침에 따라 은/는 */
  const eun = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return esc(w) + (c >= 0 && c < 11172 && c % 28 ? '은' : '는'); };
  const headline = p => `${eun(p.topic)} ${esc(p.name)}에게`;
  const safe = u => /^https?:\/\//i.test(u || '') ? u : '';
  let timer; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 2600); };
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => { throw new Error('연결되지 않았습니다. 인터넷을 확인해 주세요'); });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || '문제가 생겼습니다'); return d;
  }
  let site = { people: [], open: false }, preview = false;   // preview: 서버 없이 화면만 볼 때
  const NOTE = '지금은 화면 미리보기라 접수되지 않습니다';

  function home() {
    app.innerHTML = `
      <section class="hero">
        <div class="say"><h1>좋은 곳은 늘<br>아는 사람이 알려줬습니다</h1>
          <p>검색하면 다 나오는데도 우리는 꼭 친구에게 물어봅니다. 그 사람을 알기 때문입니다. 여기서는 어떤 사람인지 먼저 읽고, 그 사람이 아는 곳을 삽니다.</p>
          <a class="btn full" href="#people">누구에게 물어볼까요</a></div>
        ${img('note')}
      </section>
      <section class="sec" id="s-people"><ul class="who">${site.people.map(p => `
        <li><a href="#${esc(p.slug)}">${img(p.drawing)}<strong>${headline(p)}</strong>
          <div><p>${esc(p.line)}</p><p class="soft">${p.pack.count ? `${esc(p.pack.title)}, ${p.pack.count}곳 ${won(p.pack.price)}` : '목록을 쓰는 중'}</p></div></a></li>`).join('') || '<li><p style="padding:28px 0">첫 번째 사람들이 목록을 쓰고 있습니다.</p></li>'}</ul></section>
      <section class="sec why">
        <div><h3>사람을 먼저 봅니다</h3><p>무엇을 공부했고, 무슨 일을 하고, 무엇에 빠져 있는지 알고 나서 고릅니다.</p></div>
        <div><h3>직접 가 본 곳만 있습니다</h3><p>협찬이나 광고로 넣은 곳은 없습니다. 좋아하는 이유를 그 사람의 말로 적습니다.</p></div>
        <div><h3>친구에게만 하던 말까지</h3><p>무엇을 시키고 언제 가야 하는지, 아는 사이라서 해 주는 얘기가 함께 옵니다.</p></div>
      </section>
      <section class="call"><img src="images/flower.webp" alt=""><div><h2>친구들이 늘 당신에게 묻는 것이 있다면</h2><a class="btn" href="#join">함께하기</a></div></section>`;
  }

  const items = list => `<ol class="items">${list.map(i => `<li><div><p class="area">${esc(i.area)}</p><h3>${esc(i.name)}</h3></div><p class="pre">${esc(i.why)}</p>
    ${i.tip ? `<p class="tip pre">${esc(i.tip)}</p>` : ''}${safe(i.link) ? `<a class="go" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">지도나 홈페이지 보기</a>` : ''}</li>`).join('')}</ol>`;
  const about = p => `${p.facts?.length ? `<h2>${esc(p.name)}, 이런 사람입니다</h2><ul class="facts">${p.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}`;

  function person(p) {
    const k = p.pack, ready = k.count > 0, can = site.open && ready;
    app.innerHTML = `
      <section class="hero"><div class="say"><h1 class="big">${headline(p)}</h1><p>${esc(p.line)}</p>${ready ? '<a class="btn full" href="#pack" data-jump>목록 보기</a>' : ''}</div>${img(p.drawing)}</section>
      <section class="read">${about(p)}${p.intro ? `<p class="lead pre" style="margin-top:36px">${esc(p.intro)}</p>` : ''}</section>
      <section class="read" id="pack">${ready ? `
        <h2>${esc(k.title)}</h2>${k.about ? `<p class="lead pre">${esc(k.about)}</p>` : ''}
        <p class="soft">${[k.fit && `이런 분께: ${esc(k.fit)}`, k.checked && `마지막으로 확인한 때: ${esc(k.checked)}`].filter(Boolean).join('<br>')}</p>
        ${items(k.preview)}
        <div class="buy"><h2>${k.count - k.preview.length}곳이 더 있습니다</h2><p class="price">${won(k.price)}</p>
          ${can ? `<form id="order"><div class="two"><label for="o-name">입금자 이름<input id="o-name" required maxlength="30" autocomplete="name"></label>
            <label for="o-contact">연락처<input id="o-contact" required maxlength="80" autocomplete="tel"></label></div>
            <label class="check" for="o-agree"><input type="checkbox" id="o-agree" required><span>입금이 확인되면 전체 목록이 바로 열리고, 열린 뒤에는 단순 변심으로 환불되지 않는다는 점을 확인했습니다.</span></label>
            <p class="err" role="alert"></p><button class="btn full">주문하고 계좌 보기</button></form>` : '<p>곧 판매를 시작합니다.</p>'}
        </div>` : `<h2>목록을 쓰는 중입니다</h2><p>${esc(p.name)}님이 직접 가 본 곳을 고르고 있습니다.</p>`}
      </section>
      <section class="sec"><a class="go" href="#people">다른 사람에게 물어보기</a></section>`;
    $('#order')?.addEventListener('submit', async e => {
      e.preventDefault(); const b = $('button', e.target), err = $('.err', e.target); b.disabled = true; err.textContent = '';
      try { const o = await api('POST', 'api/orders', { slug: p.slug, amount: k.price, name: $('#o-name').value, contact: $('#o-contact').value, agree: $('#o-agree').checked }); location.hash = 'order-' + o.token; }
      catch (x) { err.textContent = x.message; b.disabled = false; }
    });
  }

  async function order(t) {
    app.innerHTML = '<section class="plain narrow"><p>주문을 불러오는 중입니다</p></section>';
    let o; try { o = await api('GET', 'api/orders/' + t); } catch (x) { return void ($('.plain').innerHTML = `<h1>주문을 열 수 없습니다</h1><p>${esc(x.message)}</p>`); }
    const keep = '<button class="btn" type="button" data-copy-link>이 페이지 주소 복사</button>';
    if (o.status === 'paid') {
      const p = o.person;
      app.innerHTML = `<section class="hero"><div class="say"><h1>${esc(p.pack.title)}</h1><p>${headline(p)} 받은 목록입니다. 이 주소로 언제든 다시 볼 수 있습니다.</p>${keep}</div>${img(p.drawing)}</section><section class="read">${p.pack.about ? `<p class="lead pre">${esc(p.pack.about)}</p>` : ''}${items(p.pack.items)}</section><section class="read">${about(p)}</section>`;
    } else app.innerHTML = `<section class="plain narrow">${o.status === 'waiting' ? `
      <h1>입금을 기다리고 있습니다</h1><p>확인되면 바로 이 페이지에 전체 목록이 열립니다. 다시 들어올 수 있도록 주소를 꼭 보관해 주세요.</p>
      <dl class="bank"><dt>패키지</dt><dd>${esc(o.title)}</dd><dt>금액</dt><dd>${won(o.amount)}</dd><dt>계좌</dt><dd class="pre">${esc(o.bank)}</dd><dt>입금자</dt><dd>${esc(o.name)}</dd><dt>주문번호</dt><dd>${esc(o.code)}</dd></dl>
      <div style="display:flex;flex-wrap:wrap;gap:12px"><button class="btn full" type="button" data-again>입금 확인됐는지 보기</button>${keep}</div>`
      : '<h1>취소된 주문입니다</h1>'}<p class="soft pre" style="margin-top:32px">문의: ${esc(o.contact)}</p></section>`;
  }

  function join() {
    app.innerHTML = `<section class="hero"><div class="say"><h1>유명하지 않아도 됩니다</h1><p>팔로워 수는 묻지 않습니다. 친구들이 여행 전에, 약속 전에 늘 당신에게 먼저 물어본다면 그것으로 충분합니다.</p></div>${img('flower')}</section>
      <section class="sec why"><div><h3>제품은 팔지 않습니다</h3><p>직접 가 보고 겪어 본 것의 목록만 팝니다.</p></div><div><h3>소개부터 함께 만듭니다</h3><p>당신이 어떤 사람인지가 상품의 절반입니다. 이야기를 듣고 함께 정리합니다.</p></div><div><h3>판매액의 80%를 드립니다</h3><p>결제 수수료는 저희가 부담합니다.</p></div></section>
      <section class="read"><h2>이야기를 들려주세요</h2><form id="apply">
        <label for="a-topic">친구들이 나에게 늘 묻는 것<input id="a-topic" required maxlength="30" placeholder="동네 빵집, 도쿄 숙소, 조용한 카페"></label>
        <label for="a-name">이름<input id="a-name" required maxlength="40" autocomplete="name"></label>
        <label for="a-contact">연락받을 곳<input id="a-contact" required maxlength="100"></label>
        <label for="a-link">나를 볼 수 있는 곳<input id="a-link" maxlength="300"><small>없으면 비워 두세요</small></label>
        <label for="a-about">어쩌다 그걸 잘 알게 됐나요<textarea id="a-about" maxlength="1500"></textarea></label>
        <p class="err" role="alert"></p><button class="btn full">보내기</button></form></section>`;
    keepForm('#apply');
    $('#apply').addEventListener('submit', async e => {
      e.preventDefault(); const err = $('.err', e.target), v = n => $('#a-' + n).value; err.textContent = '';
      if (preview) return void (err.textContent = NOTE);
      try { await api('POST', 'api/applies', { topic: v('topic'), name: v('name'), contact: v('contact'), link: v('link'), about: v('about') }); drop('#apply'); e.target.outerHTML = '<p class="lead">잘 받았습니다. 읽어 보고 연락드리겠습니다.</p>'; } catch (x) { err.textContent = x.message; }
    });
  }
  const mem = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  function keepForm(s) { const f = $(s), d = mem.get(s) || {}; for (const e of f.querySelectorAll('input,textarea')) e.value = d[e.id] || ''; f.addEventListener('input', e => { d[e.target.id] = e.target.value; mem.set(s, d); }); }
  const drop = s => { try { localStorage.removeItem(s); } catch {} };

  /* 작성지: 지인이 받은 주소로 들어와 직접 씁니다. 쓰는 대로 저장됩니다 */
  const DRAW = { chair: '의자', owl: '부엉이', cup: '찻잔', bowl: '밥그릇', rabbit: '토끼', bear: '곰', gull: '갈매기', snail: '달팽이', fox: '여우', flower: '꽃' };
  const blank = () => ({ name: '', area: '', why: '', tip: '', link: '', open: false });
  let leaving = null;
  async function write(t) {
    let d, saved = null, busy = false, dirty = false, wait, dead = false; const local = 'write-note';
    if (t && !preview) { app.innerHTML = '<section class="plain narrow"><p>작성지를 불러오는 중입니다</p></section>'; try { const r = await api('GET', 'api/write/' + t); d = r.draft; saved = r.saved; } catch (x) { return void ($('.plain').innerHTML = `<h1>작성지를 열 수 없습니다</h1><p>${esc(x.message)}</p>`); } }
    else d = mem.get(local) || { name: '', topic: '', line: '', intro: '', facts: [], drawing: 'flower', pack: { title: '', about: '', fit: '', checked: '', price: 0, items: [] } };
    const server = t && !preview; while (d.pack.items.length < 3) d.pack.items.push(blank());
    const f = (id, label, val, o = {}) => `<label for="w-${id}">${label}${o.area ? `<textarea id="w-${id}" data-f="${id}" maxlength="${o.max || 800}" placeholder="${esc(o.ex || '')}">${esc(val)}</textarea>` : `<input id="w-${id}" data-f="${id}" maxlength="${o.max || 80}" placeholder="${esc(o.ex || '')}" value="${esc(val)}"${o.num ? ' inputmode="numeric"' : ''}>`}${o.help ? `<small>${o.help}</small>` : ''}</label>`;
    const itemHtml = (i, n) => `<fieldset class="item"><header><h3>${n + 1}번째 장소</h3><button class="link" type="button" data-del="${n}">지우기</button></header>
      <div class="two">${f(`i.${n}.name`, '이름', i.name, { max: 60 })}${f(`i.${n}.area`, '지역', i.area, { max: 60, ex: '서울 연희동, 런던 킹스크로스' })}</div>
      ${f(`i.${n}.why`, '왜 좋아하나요', i.why, { area: 1, ex: '언제 처음 갔는지, 누구와 갔는지, 왜 또 가는지' })}
      ${f(`i.${n}.tip`, '친구에게만 해 주는 말', i.tip, { area: 1, max: 500, ex: '꼭 시킬 것, 피할 시간, 앉을 자리' })}
      ${f(`i.${n}.link`, '지도나 홈페이지 주소', i.link, { max: 400, ex: 'https://' })}
      <label class="check" for="w-open${n}"><input type="checkbox" id="w-open${n}" data-open="${n}"${i.open ? ' checked' : ''}><span>사기 전에 미리 보여 줘도 되는 곳</span></label></fieldset>`;
    const drawItems = () => { $('#w-items').innerHTML = d.pack.items.map(itemHtml).join(''); };
    app.innerHTML = `<section class="plain narrow"><h1>친구에게 말하듯이 적어 주세요</h1><p>잘 쓴 글보다 평소 말투가 좋습니다. 카톡으로 친구에게 알려 줄 때처럼 쓰면 됩니다. 쓰는 대로 저장되니 여러 번 나눠 적어도 괜찮습니다.</p>
      <div class="form"><div class="two">${f('name', '보여 줄 이름', d.name, { max: 20 })}${f('topic', '친구들이 나에게 늘 묻는 것', d.topic, { max: 14, ex: '맛집' })}</div>
      ${f('line', '나를 한 줄로', d.line, { help: '예: 전시를 만드는 사람이 고른 식당' })}
      ${f('facts', '나는 이런 사람', d.facts.join('\n'), { area: 1, max: 700, help: '한 줄에 하나씩. 공부한 것, 하는 일, 빠져 있는 것. 회사나 학교 이름은 밝혀도 괜찮을 때만 적어 주세요' })}
      ${f('intro', '어쩌다 이걸 잘 알게 됐나요', d.intro, { area: 1, max: 600 })}
      <div><p style="font-weight:500">나와 어울리는 그림</p><div class="pick">${Object.entries(DRAW).map(([k, v]) => `<button type="button" data-draw="${k}" aria-label="${v}" aria-pressed="${k === d.drawing}"><img src="images/${k}.webp" alt=""></button>`).join('')}</div></div></div>
      <h2>목록</h2><div class="form">${f('p.title', '제목', d.pack.title, { max: 50, ex: '손님이 오면 데려가는 식당' })}
      ${f('p.about', '이 목록을 어떻게 골랐나요', d.pack.about, { area: 1 })}
      <div class="two">${f('p.fit', '어떤 사람에게 맞을까요', d.pack.fit, { max: 200 })}${f('p.checked', '마지막으로 가 본 때', d.pack.checked, { max: 40, ex: '2026년 12월' })}</div>
      ${f('p.price', '가격(원)', d.pack.price || '', { num: 1, max: 9, help: '정하기 어려우면 비워 두세요' })}
      <div id="w-items"></div><button class="btn" type="button" data-add>장소 더하기</button>
      ${server ? `<label class="check" for="w-consent"><input type="checkbox" id="w-consent"${d.consent ? ' checked' : ''}><span>여기 적은 이름, 소개, 목록을 SUNFLECK에 공개하고 판매하는 데 동의합니다. 협찬받은 곳은 없습니다.</span></label>` : ''}</div>
      <div class="save"><span id="w-state" role="status">${server ? '저장되어 있습니다' : '이 기기에만 저장됩니다'}</span>${server ? '<button class="btn full" type="button" data-save>저장</button>' : '<button class="btn full" type="button" data-copy>적은 내용 복사</button>'}</div></section>`;
    drawItems();
    const state = s => { const e = $('#w-state'); if (e && !dead) e.textContent = s; };
    async function save() {
      clearTimeout(wait); if (!server) return mem.set(local, d); if (busy || !dirty) return; busy = true; dirty = false; state('저장하는 중');
      try { const r = await api('PUT', 'api/write/' + t, { draft: d, saved }); saved = r.saved; state(r.missing.length ? '저장했습니다. 남은 것: ' + r.missing.join(', ') : '저장했습니다. 모두 채웠습니다'); }
      catch (x) { dirty = true; state('저장하지 못했습니다. ' + x.message); busy = false; return; }
      busy = false; if (dirty) save();
    }
    const touch = () => { dirty = true; if (!server) return save(); state('쓰는 중'); clearTimeout(wait); wait = setTimeout(save, 1200); };
    const root = $('.plain');
    root.addEventListener('input', e => {
      const el = e.target, k = el.dataset.f; if (el.id === 'w-consent') d.consent = el.checked; else if (el.dataset.open) d.pack.items[el.dataset.open].open = el.checked;
      else if (k === 'facts') d.facts = el.value.split('\n').map(x => x.trim()).filter(Boolean); else if (k === 'p.price') d.pack.price = Number(el.value.replace(/\D/g, ''));
      else if (k?.startsWith('p.')) d.pack[k.slice(2)] = el.value; else if (k?.startsWith('i.')) { const [, n, key] = k.split('.'); d.pack.items[n][key] = el.value; } else if (k) d[k] = el.value; touch();
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
      if (x.draw) { d.drawing = x.draw; for (const q of root.querySelectorAll('[data-draw]')) q.setAttribute('aria-pressed', q === b); touch(); }
      else if ('add' in x) { d.pack.items.push(blank()); drawItems(); $(`#w-items .item:last-child input`).focus(); }
      else if (x.del) { const i = d.pack.items[x.del]; if ((i.name || i.why || i.tip) && b.textContent === '지우기') return void (b.textContent = '정말 지우기'); d.pack.items.splice(x.del, 1); drawItems(); touch(); }
      else if ('save' in x) { dirty = true; save(); }
      else if ('copy' in x) copy([`이름: ${d.name}`, `주제: ${d.topic}`, `한 줄: ${d.line}`, `이런 사람:\n${d.facts.map(q => '- ' + q).join('\n')}`, `계기: ${d.intro}`, `그림: ${DRAW[d.drawing]}`, `\n제목: ${d.pack.title}`, `고른 기준: ${d.pack.about}`, `맞는 사람: ${d.pack.fit}`, `확인한 때: ${d.pack.checked}`, `가격: ${d.pack.price || ''}`,
        ...d.pack.items.filter(i => i.name).map((i, n) => `\n${n + 1}. ${i.name} (${i.area})${i.open ? ' 미리보기' : ''}\n이유: ${i.why}\n친구에게만: ${i.tip}\n${i.link}`)].join('\n'));
    });
    leaving = () => { if (dirty) save(); dead = true; };
    window.onbeforeunload = e => { if (server && (dirty || busy)) e.preventDefault(); };
  }
  const copy = s => (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('복사했습니다'), () => toast('복사하지 못했습니다'));

  function route() {
    leaving?.(); leaving = null; window.onbeforeunload = null;
    const id = decodeURIComponent(location.hash.slice(1)), p = site.people.find(x => x.slug === id);
    if (id.startsWith('order-')) order(id.slice(6)); else if (id === 'write' || id.startsWith('write-')) write(id.slice(6)); else if (id === 'join') join(); else if (p) person(p); else home();
    document.title = p ? `${p.topic} ${p.name} | SUNFLECK` : 'SUNFLECK';
    scrollTo(0, id === 'people' ? $('#s-people').offsetTop : 0);
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && 'jump' in a.dataset) { e.preventDefault(); $('#pack').scrollIntoView(); } else if (a && a.hash === location.hash) { e.preventDefault(); route(); }
    if (e.target.closest('[data-again]')) route(); if (e.target.closest('[data-copy-link]')) copy(location.href);
  });
  (async () => {
    try { site = await api('GET', 'api/home'); } catch { try { site = await api('GET', 'preview.json'); preview = true; } catch { app.innerHTML = '<section class="plain"><h1>잠시 뒤에 다시 와 주세요</h1></section>'; return; } }
    $('#biz').textContent = preview ? '공개 전 미리보기입니다.' : [site.business, site.contact && '문의: ' + site.contact].filter(Boolean).join('\n'); route();
  })();
}
