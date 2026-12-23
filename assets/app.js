/* SUNFLECK — 빌드 없이 동작하는 화면 전환과 구입(시연) */
{
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const won = n => n.toLocaleString('ko-KR') + '원';
  const person = id => PEOPLE.find(p => p.id === id);
  const src = name => `images/${name}.webp`;

  /* 보관함: 이 브라우저에만 저장. 저장소를 못 쓰는 환경이면 화면을 닫을 때까지만 유지 */
  const KEY = 'sunfleck-taste';
  let store = { owned: [], subs: [], draft: {} };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {}
    $('#count').textContent = PIECES.filter(has).length || '';
  };

  /* 하루 한 편 전체 공개: 보는 사람의 날짜 기준으로 순서대로 바뀜 */
  const todays = () => {
    const d = new Date();
    return PIECES[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % PIECES.length];
  };
  const has = p => store.owned.includes(p.id) || store.subs.includes(p.by);
  const canRead = p => has(p) || p === todays();

  const colors = p => `style="--field:${p.field}"`;
  const card = p => `
    <a class="card" href="#${p.id}">
      <div class="pic" ${colors(p)}><img src="${src(p.image)}" alt="" loading="lazy" width="1080" height="1350"></div>
      <h3>${p.title}</h3>
      <p><b>${person(p.by).name}</b> · ${p.kind}, ${p.unit}</p>
      <p>${has(p) ? '보관함에 있음' : p === todays() ? '오늘 전체 공개' : won(p.price)}</p>
    </a>`;

  let kind = '전체';
  const grid = () => PIECES.filter(p => kind === '전체' || p.kind === kind).map(card).join('');

  function home() {
    const t = todays();
    app.innerHTML = `
      <section class="split" ${colors(t)}>
        <div class="say">
          <p>오늘의 취향. 자정까지 전체 공개합니다.</p>
          <div>
            <h1><a href="#${t.id}">${t.title}</a></h1>
            <p class="who"><b>${person(t.by).name}</b><span>${t.kind}, ${t.unit}</span></p>
            <a class="btn full" href="#${t.id}">지금 읽기</a>
          </div>
        </div>
        <a class="pic" href="#${t.id}" tabindex="-1" aria-hidden="true"><img src="${src(t.image)}" alt=""></a>
      </section>

      <section class="sec" id="s-people">
        <header><h2>유명한 사람 대신, 취향이 분명한 사람</h2></header>
        <div class="words">
          <ul>${PEOPLE.map(p => `
            <li><a href="#${p.id}" data-img="${p.cover}">
              <strong>${p.keyword}</strong>
              <small>${p.name}<img src="${src(p.cover)}" alt="" loading="lazy"></small>
            </a></li>`).join('')}
          </ul>
          <div class="show" aria-hidden="true">${PEOPLE.map((p, i) => `<img src="${src(p.cover)}" alt="" data-for="${p.cover}"${i ? '' : ' class="on"'}>`).join('')}</div>
        </div>
      </section>

      <section class="sec" id="s-browse">
        <header>
          <h2>큐레이션</h2>
          <div class="tabs" role="group" aria-label="종류">${['전체', ...KINDS].map(k => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${k}</button>`).join('')}</div>
        </header>
        <div class="grid">${grid()}</div>
      </section>

      <section class="call">
        <img src="${src('garden')}" alt="">
        <div><h2>한 가지를 오래 좋아했다면,<br>그것도 팔 수 있습니다</h2>
        <a class="btn" href="#join">큐레이터 제안 보기</a></div>
      </section>`;
  }

  function piece(p) {
    const w = person(p.by), all = canRead(p), rest = p.items.length - p.open;
    document.body.classList.toggle('has-bar', !all);
    app.innerHTML = `
      <article>
        <section class="split" ${colors(p)}>
          <div class="say">
            <p>${p.kind}, ${p.unit}</p>
            <div>
              <h1>${p.title}</h1>
              <p class="who"><a href="#${w.id}"><b>${w.name}</b></a><a href="#${w.id}">${w.keyword}</a></p>
              ${has(p) ? '<p>보관함에 있습니다</p>'
                : `${all ? '<p>오늘은 전체 공개라 끝까지 읽을 수 있습니다. 계속 두고 보려면 구입하세요.</p>' : ''}
                   <button class="btn full" type="button" data-buy="${p.id}">${won(p.price)}에 구입</button>`}
            </div>
          </div>
          <div class="pic"><img src="${src(p.image)}" alt=""></div>
        </section>
        <div class="read">
          <p class="intro">${p.intro}</p>
          <p class="when">${p.when} 권합니다.</p>
          <ol class="steps">${p.items.slice(0, all ? undefined : p.open).map(([a, b, c]) => `
            <li><span>${a}</span><div><h3>${b}</h3><p>${c}</p></div></li>`).join('')}
          </ol>
          ${all ? '' : `
          <div class="lock" ${colors(p)}>
            <h2>나머지 ${rest}개는 구입한 뒤 열립니다</h2>
            <p>한 번 사면 보관함에서 계속 볼 수 있습니다.</p>
            <button class="btn full" type="button" data-buy="${p.id}">${won(p.price)}에 구입</button>
          </div>`}
        </div>
      </article>
      ${others(PIECES.filter(q => q !== p && (q.by === p.by || q.kind === p.kind)).sort((a, b) => (b.by === p.by) - (a.by === p.by)).slice(0, 3), '이어서 볼 만한 것')}
      <div class="bar"><b>${won(p.price)}</b><button class="btn full" type="button" data-buy="${p.id}">구입</button></div>`;
  }
  const others = (list, title) => list.length ? `<section class="sec"><header><h2>${title}</h2></header><div class="grid">${list.map(card).join('')}</div></section>` : '';

  function profile(w) {
    const list = PIECES.filter(p => p.by === w.id), c = list.find(p => p.image === w.cover) || list[0], sub = store.subs.includes(w.id);
    app.innerHTML = `
      <section class="split" ${colors(c)}>
        <div class="say">
          <p>${w.name}</p>
          <div>
            <h1>${w.keyword}</h1>
            <p>${w.bio}</p>
            ${sub ? '<p>구독 중입니다. 이 사람의 큐레이션이 모두 열려 있습니다.</p>'
              : `<button class="btn full" type="button" data-sub="${w.id}">월 ${won(w.monthly)}에 구독</button>`}
          </div>
        </div>
        <div class="pic"><img src="${src(w.cover)}" alt=""></div>
      </section>
      ${others(list, `${w.name}의 큐레이션`)}`;
  }

  function library() {
    const mine = PIECES.filter(has), subs = PEOPLE.filter(p => store.subs.includes(p.id));
    app.innerHTML = `
      <section class="plain">
        <h1>보관함</h1>
        ${mine.length ? '<p>구입한 큐레이션과 구독 중인 사람의 큐레이션이 모입니다.</p>'
          : '<p>아직 비어 있습니다. 구입하거나 구독하면 여기에 모입니다.</p><a class="btn full" href="#browse">큐레이션 둘러보기</a>'}
        ${subs.length ? `<ul class="subs">${subs.map(p => `<li><a href="#${p.id}">${p.keyword}, ${p.name}</a><button class="link" type="button" data-unsub="${p.id}">구독 해지</button></li>`).join('')}</ul>` : ''}
        <div class="grid">${mine.map(card).join('')}</div>
      </section>`;
  }

  function join() {
    app.innerHTML = `
      <section class="plain join">
        <div>
          <h1>유명하지 않아도 됩니다</h1>
          <p>팔로워 수는 묻지 않습니다. 취향을 한 마디로 말할 수 있고, 그걸 오래 해 온 사람을 찾습니다.</p>
          <dl>
            <div><dt>제품을 팔지 않습니다</dt><dd>협찬도 공동구매도 없습니다. 직접 짠 코스, 목록, 순서가 상품입니다.</dd></div>
            <div><dt>키워드 하나로 시작합니다</dt><dd>‘비수기’, ‘계단’, ‘혼자 먹는 저녁’처럼 이름보다 키워드가 먼저 보입니다.</dd></div>
            <div><dt>한 편이면 충분합니다</dt><dd>첫 큐레이션은 항목 다섯 개 정도면 됩니다. 그림과 편집은 함께 만듭니다.</dd></div>
            ${SITE.creatorShare ? `<div><dt>판매액의 ${SITE.creatorShare}%를 드립니다</dt><dd>낱편 판매와 구독 모두 같습니다. 결제 수수료는 저희가 부담합니다.</dd></div>` : ''}
          </dl>
        </div>
        <div>
          <form id="apply">
            <label for="f-word">취향을 한 마디로<input id="f-word" required maxlength="20" autocomplete="off"><small>스무 자 안에서</small></label>
            <label for="f-name">이름 또는 활동명<input id="f-name" required maxlength="40" autocomplete="name"></label>
            <label for="f-link">볼 수 있는 곳<input id="f-link" required maxlength="200" autocomplete="off"><small>인스타그램, 블로그, 플레이리스트 어디든</small></label>
            <label for="f-first">첫 큐레이션으로 만들고 싶은 것<textarea id="f-first" maxlength="600"></textarea></label>
            <button class="btn full" type="submit">제안서 만들기</button>
          </form>
          <div id="sent" hidden tabindex="-1">
            <h2>이 내용을 메일로 보내 주세요</h2>
            <p style="margin:12px 0 20px">받는 곳: ${SITE.contactEmail}</p>
            <pre></pre>
            <div><a class="btn full" id="mail">메일 앱 열기</a><button class="btn" type="button" data-copy>내용 복사</button><button class="btn" type="button" data-edit>고치기</button></div>
          </div>
        </div>
      </section>`;
    for (const el of app.querySelectorAll('input,textarea')) el.value = store.draft[el.id] || '';
  }

  /* 주소의 #이름 하나로 화면을 고름 */
  function route(keep) {
    const id = location.hash.slice(1);
    if (id === 'app') return app.focus();
    document.body.classList.remove('has-bar');
    const p = PIECES.find(x => x.id === id), w = person(id);
    const name = p ? p.title : w ? `${w.keyword}, ${w.name}` : id === 'library' ? '보관함' : id === 'join' ? '큐레이터 제안' : '';
    p ? piece(p) : w ? profile(w) : id === 'library' ? library() : id === 'join' ? join() : home();
    document.title = name ? `${name} | SUNFLECK` : 'SUNFLECK';
    for (const a of document.querySelectorAll('.top nav a')) a.toggleAttribute('aria-current', a.hash.slice(1) === id);
    save();
    if (keep === true) return;
    const spot = id === 'people' || id === 'browse' ? $('#s-' + id) : null;
    scrollTo(0, spot ? spot.offsetTop - 20 : 0);
    if (keep) app.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);

  const box = $('#buy');
  function openBuy(p) {
    const w = person(p.by);
    box.innerHTML = `
      <h2 id="buy-title">${p.title}</h2>
      <button class="opt" type="button" data-own="${p.id}"><span>이 큐레이션만</span><span>${won(p.price)}</span><small>한 번 사면 계속 볼 수 있습니다</small></button>
      <button class="opt" type="button" data-sub="${w.id}"><span>${w.name} 구독</span><span>월 ${won(w.monthly)}</span><small>구독하는 동안 이 사람의 큐레이션이 모두 열립니다</small></button>
      <p class="hint">결제 연결 전 시연입니다. 고르면 돈이 나가지 않고 바로 보관함에 담깁니다.</p>
      <button class="link" type="button" data-close>닫기</button>`;
    box.showModal();
  }
  let timer;
  function toast(text) {
    const t = $('#toast'); t.textContent = text; t.classList.add('on');
    clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 2600);
  }

  document.addEventListener('click', e => {
    if (e.target === box) return box.close();
    /* 같은 메뉴를 다시 눌러도 그 자리로 이동 */
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash) { e.preventDefault(); return route(); }
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.kind) {
      kind = d.kind; $('.grid').innerHTML = grid();
      for (const x of document.querySelectorAll('[data-kind]')) x.setAttribute('aria-pressed', x === b);
    } else if (d.buy) openBuy(PIECES.find(p => p.id === d.buy));
    else if (d.own) { store.owned.push(d.own); done('보관함에 담았습니다'); }
    else if (d.sub) { store.subs.push(d.sub); done(`${person(d.sub).name}, 구독을 시작했습니다`); }
    else if (d.unsub) { store.subs = store.subs.filter(x => x !== d.unsub); done('구독을 해지했습니다'); }
    else if ('close' in d) box.close();
    else if ('edit' in d) { $('#sent').hidden = true; $('#apply').hidden = false; $('#f-word').focus(); }
    else if ('copy' in d) navigator.clipboard.writeText($('#sent pre').textContent).then(() => toast('복사했습니다'), () => toast('복사하지 못했습니다. 글을 직접 선택해 주세요'));
  });
  function done(text) { if (box.open) box.close(); save(); route(true); toast(text); }

  const peek = e => {
    const a = e.target.closest?.('[data-img]'); if (!a) return;
    for (const i of document.querySelectorAll('.show img')) i.classList.toggle('on', i.dataset.for === a.dataset.img);
  };
  document.addEventListener('pointerover', peek);
  document.addEventListener('focusin', peek);

  document.addEventListener('input', e => { if (e.target.id?.startsWith('f-')) { store.draft[e.target.id] = e.target.value; save(); } });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $(id).value.trim();
    const text = `취향: ${v('#f-word')}\n이름: ${v('#f-name')}\n볼 수 있는 곳: ${v('#f-link')}\n\n첫 큐레이션\n${v('#f-first') || '아직 정하지 않음'}`;
    $('#sent pre').textContent = text;
    $('#mail').href = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('[SUNFLECK] 큐레이터 제안: ' + v('#f-word'))}&body=${encodeURIComponent(text)}`;
    $('#apply').hidden = true; $('#sent').hidden = false; $('#sent').focus();
  });

  route();
}
