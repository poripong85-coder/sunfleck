/* 손님 화면(#home, #사람), 주문(#order-…), 작성지(#write-…), 함께하기(#join) */
{
  const $ = (s, el = document) => el.querySelector(s), app = $('#app');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const won = n => Number(n).toLocaleString('ko-KR') + '원';
  const pic = (svg, c = '') => `<div class="pic ${c}">${svg}</div>`;
  /* 받침에 따라 은/는 */
  const eun = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return esc(w) + (c >= 0 && c < 11172 && c % 28 ? '은' : '는'); };
  const headline = p => p.topic ? `${eun(p.topic)} ${esc(p.name)}에게` : esc(p.name);
  /* 그림 하나, 한마디 하나 */
  const cover = (title, art, under = '', c = '') => `<section class="cover">${pic(art, c)}<h1>${title}</h1>${under}</section>`;
  const tastes = (p, tag = 'li') => (p.pack.tastes || []).map(t => `<${tag}>${esc(t)}</${tag}>`).join('');
  const safe = u => /^https?:\/\//i.test(u || '') ? u : '';
  let timer; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 2600); };
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => { throw new Error('연결되지 않았습니다. 인터넷을 확인해 주세요'); });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || '문제가 생겼습니다'); return d;
  }
  let site = { people: [], open: false }, preview = false;   // preview: 서버 없이 화면만 볼 때
  const NOTE = '지금은 화면 미리보기라 접수되지 않습니다';

  function home() {
    app.innerHTML = cover('좋은 취향은 대개 조용합니다.', Art.trio(), '<p>자신을 알리는 데는 관심이 없고, 좋아하는 것에 오래 몰두해 온 사람들이 있어요. 그런 사람이 친구에게만 알려 주던 것을 여기에 모아요.</p>', 'wide') + `
      <div id="s-people">${site.people.map(p => `<section class="slide">${pic(Art.person(p.drawing, 'think'))}<h2>${headline(p)}${p.topic ? '.' : ''}</h2><p>${esc(p.line)}</p>
        ${p.pack.tastes?.length ? `<ul class="tastes">${tastes(p)}</ul><p>이런 사람이라면 좋아할 만한 ${p.pack.count}곳이에요.${p.pack.price ? ' ' + won(p.pack.price) : ''}</p>` : p.pack.count ? `<p class="soft">${esc(p.pack.title)}, ${won(p.pack.price)}</p>` : ''}
        <a class="btn" href="#${esc(p.slug)}">${esc(p.name)} 이야기 읽기</a></section>`).join('') || '<section class="slide"><p>첫 번째 사람들이 이야기를 쓰고 있어요.</p></section>'}</div>
      <section class="slide">${pic(Art.person('tangerine'))}<h2>귤의 선물들.</h2><p>귤과 결이 닮은 사람이라면 좋아할 만한 것들을 골랐어요. 오늘 마음에 맞는 상자를 열고, 하나만 가져가세요.</p>
        <ul class="tastes">${GIFTS.boxes.map(b => `<li><a class="go" href="#gifts-${b.id}">${esc(b.title)}</a></li>`).join('')}</ul></section>
      ${invite()}
      <section class="slide">${pic(Art.person('chestnut', 'work'))}<h2>잘 알리는 사람보다, 깊이 사는 사람.</h2>
        <p>겪은 것의 깊이보다 잘 포장해서 풀어내는 능력이 더 중요해 보일 때가 있어요. 여기서는 반대로 합니다. 얼굴 대신 작은 열매가 인사하고, 본명도 하는 일도 묻지 않아요. 그 취향을 믿게 하는 이야기 하나면 됩니다. 협찬과 광고는 받지 않아요.</p>
        ${site.join ? '<a class="btn full" href="#join">함께하기</a>' : ''}</section>`;
  }

  /* 날이 바뀌는 자리에만 제목을 넣습니다 */
  const dayOf = (list, n) => list[n].day && list[n].day !== list[n - 1]?.day ? `<h3 class="day">${esc(list[n].day)}</h3>` : '';
  const stops = list => { const days = []; for (const i of list) (days.at(-1)?.[0].day === i.day ? days.at(-1) : (days.push([]), days.at(-1))).push(i);
    return `<div class="days">${days.map(d => `<section>${d[0].day ? `<h3>${esc(d[0].day)}</h3>` : ''}<ol>${d.map(i => `<li><strong>${esc(i.name)}</strong>${Art.icon(i.icon)}${i.note ? `<span class="soft">${esc(i.note)}</span>` : ''}</li>`).join('')}</ol></section>`).join('')}</div>`; };
  const items = list => `<ol class="items">${list.map((i, n) => `<li>${dayOf(list, n)}<div>${i.taste ? `<p class="soft">${esc(i.taste)}</p>` : ''}<p class="area">${esc(i.area)}</p><h3>${esc(i.name)}</h3>${i.note ? `<p class="soft">${esc(i.note)}</p>` : ''}</div><p class="pre">${esc(i.why)}</p>
    ${i.tip ? `<p class="tip pre">${esc(i.tip)}</p>` : ''}${safe(i.link) ? `<a class="go" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">지도나 홈페이지 보기</a>` : ''}</li>`).join('')}</ol>`;
  const about = p => `${p.facts?.length || p.intro ? `${p.story ? '' : pic(Art.person(p.drawing, 'write'))}<h2>왜 ${esc(p.name)}에게 묻냐면</h2>` : ''}${p.facts?.length ? `<ul class="facts">${p.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${p.intro ? `<p class="lead pre after">${esc(p.intro)}</p>` : ''}${p.unsaid ? `<p class="unsaid"><span>말하지 않은 것</span>${esc(p.unsaid)}</p>` : ''}`;
  const story = p => p.story ? `<section class="read story">${pic(Art.person(p.drawing, 'write'))}<h2>${esc(p.storyTitle)}</h2><p class="lead pre">${esc(p.story)}</p></section>` : '';
  /* 이런 사람이라면: 업종이 아니라 읽는 사람을 기준으로 묶습니다 */
  const groups = k => k.tastes?.length ? `<p class="ask">이런 사람이라면</p><ul class="groups">${k.tastes.map(t => { const g = (k.stops || []).filter(i => i.taste === t); return `<li>${Art.icon(g.find(i => i.mark)?.mark || g.find(i => i.icon)?.icon)}<h3>${esc(t)}</h3>${g.length ? `<p>${g.map(i => `<span>${esc(i.name)}</span>`).join(' ')}</p>` : ''}</li>`; }).join('')}</ul>` : '';

  /* 귤의 선물들: 상자마다 다섯 가지, 고른 하나만 펼쳐집니다 */
  const gift = i => `<p class="soft">${esc(i.kind)}</p><h3>${esc(i.name)}</h3><p class="soft">${esc(i.meta)}</p><p class="lead pre">${esc(i.why)}</p>
    ${i.own ? `<p class="hand pre">${esc(i.own)}</p>` : ''}<div class="tip"><strong>이렇게 풀어 보세요</strong><p>${esc(i.how)}</p></div>
    ${i.note ? `<p class="soft">${esc(i.note)}</p>` : ''}${i.from ? `<p class="soft">함께 권한 곳: ${esc(i.from)}</p>` : ''}
    <p class="acts">${safe(i.link) ? `<a class="go" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">${esc(i.label)}</a>` : ''}<button class="link" type="button" data-give="${i.id}">이 선물 건네기</button></p>`;
  const found = id => { for (const b of GIFTS.boxes) { const i = b.items.find(x => x.id === id); if (i) return [b, i]; } };
  const offer = () => site.letter || { free: true, total: 10, left: 10, price: 0 }, full = () => offer().free && !offer().left;
  const cost = () => offer().free ? full() ? `처음 ${offer().total}통이 모두 찼어요` : `처음 ${offer().total}통은 무료예요` : `답장 한 통에 ${won(offer().price)}`;
  const topics = () => site.topics || [];
  const invite = () => `<section class="read" id="ask-letter"><div class="buy"><div class="pic">${Art.person('tangerine', 'write')}</div><h2>선물로 풀리지 않는 고민이 있다면</h2><p>먼저 겪어 본 사람이 한 사람에게만 답장을 써 드려요. 질문과 답장은 둘만 알아요.</p>${topics().length ? `<ul class="tastes">${topics().map(x => `<li>${esc(x.name)}</li>`).join('')}</ul><p class="price">${cost()}</p>` : ''}<a class="btn full" href="#letter">고민 편지 보내기</a></div></section>`;
  function gifts(id) {
    const hit = found(id);
    app.innerHTML = cover('귤의 선물들.', Art.person('tangerine', 'think'), '<p>좋은 걸 많이 알려 드리는 대신, 마음마다 다섯 가지만 담았어요. 상자를 고르고 그중 하나만 가져가세요. 나머지는 다음에 열어도 돼요.</p>') +
      GIFTS.boxes.map(b => { const on = hit?.[0] === b ? hit[1] : b.items[0]; return `<section class="read box" id="box-${b.id}"><div class="pic">${Art.person(b.drawing)}</div><h2>${esc(b.title)}</h2><p class="line">${esc(b.line)}</p>
        <div class="five" role="group" aria-label="${esc(b.title)}의 선물 다섯 가지">${b.items.map(i => `<button type="button" data-gift="${i.id}" aria-pressed="${i === on}">${Art.icon(i.icon)}<span>${esc(i.name)}</span></button>`).join('')}</div>
        <article class="gift" aria-live="polite">${gift(on)}</article></section>`; }).join('') + `
      ${invite()}
      <section class="read end-note"><h2>고른 방법</h2><p>같은 마음에 어울리는 것만 모으고, 왜 어울리는지 적었어요. 책은 국내외 작은 서점들이 권한 목록도 함께 살폈어요. 광고나 협찬은 없어요. 여는 날과 시간은 ${GIFTS.checked}에 확인했어요.</p><p><a class="go" href="#people">사람들의 취향도 보기</a></p></section>`;
    const el = hit ? $('#box-' + hit[0].id) : $('#box-' + CSS.escape(id)); return el;
  }

  /* 고민 편지: 질문 하나에 답장 하나. 내용은 공개하지 않습니다 */
  function letter() {
    const list = topics(), o = offer(), free = o.free, ready = list.length && !full();
    app.innerHTML = `${cover('다음을 고르는 중이라면, 편지를 보내 주세요.', Art.person('tangerine', 'write'), `<p>비슷한 마음으로 먼저 골라 본 사람이, 한 사람에게만 답장을 써 드려요.</p>${list.length ? `<p class="price">${cost()}</p>` : ''}`)}
      ${list.length ? `<section class="read"><h2>이런 것을 물어보셔도 돼요</h2><ul class="tastes">${list.map(x => `<li>${esc(x.name)}${x.about ? `<small>${esc(x.about)}</small>` : ''}</li>`).join('')}</ul></section>` : ''}
      <section class="read"><h2>둘만 아는 편지예요</h2><div class="promise"><p>질문과 답장은 글이나 강의, 책 같은 다른 콘텐츠로 만들지 않아요. 받은 답장도 다른 곳에 올리거나 팔지 말아 주세요.</p><p>취향상점을 소개할 때만, 미리 동의한 분의 내용을 누구인지 알 수 없게 고쳐 쓸 수 있어요. 동의하지 않아도 답장은 똑같아요.</p><p>답장을 보낸 뒤에는 질문과 연락처를 지워요.</p></div></section>
      ${ready ? `<section class="read"><ul class="points">${[['질문을 보내요', free ? `지금 ${o.left}통 더 받을 수 있어요.` : '지금 내는 돈은 없어요.'],
        ['읽고 나서 연락드려요', '답할 수 있는 고민인지 먼저 말씀드려요.' + (free ? '' : ' 그때 입금 방법을 알려 드려요.')],
        [free ? '연락드린 뒤 7일 안에 답장이 가요' : '입금한 뒤 7일 안에 답장이 가요', '겪어 본 만큼만 솔직하게 써요. 결과를 약속하거나, 지원서를 대신 써 드리지는 않아요.'],
        free ? [`${o.total}통이 지나면 유료로 바뀔 수 있어요`, '무료로 보낸 편지에 나중에 돈을 받는 일은 없어요.'] : ['환불은 이렇게 해요', '답장을 쓰기 전에는 언제든 전액 돌려드려요. 답장을 받은 뒤에는 단순 변심으로 환불되지 않아요. 약속한 날까지 보내지 못하면 전액 돌려드려요.']].map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ul></section>
      <section class="read"><h2>한 번에 고민 하나</h2><form id="letter">
        <fieldset class="topics"><legend>어떤 고민인가요?</legend>${list.map((x, n) => `<label for="l-t${n}"><input type="radio" name="topic" id="l-t${n}" value="${esc(x.name)}" required><span>${esc(x.name)}</span></label>`).join('')}</fieldset>
        <label for="l-now">지금 어떤 상황인가요?<textarea id="l-now" maxlength="1500" required></textarea><small>회사 이름이나 다른 사람의 이름, 회사의 비밀은 적지 않아도 돼요</small></label>
        <label for="l-ask">가장 궁금한 것 하나는 무엇인가요?<textarea id="l-ask" maxlength="500" required></textarea></label>
        <label for="l-tried">이미 해 봤거나 생각해 둔 방법이 있나요?<textarea id="l-tried" maxlength="1000"></textarea><small>없으면 비워 두세요</small></label>
        <div class="two"><label for="l-name">부를 이름<input id="l-name" required maxlength="40"><small>별명이어도 됩니다</small></label><label for="l-contact">연락받을 곳<input id="l-contact" required maxlength="100"><small>이메일이나 휴대폰 번호</small></label></div>
        <label class="check" for="l-agree"><input type="checkbox" id="l-agree" required><span>적은 질문과 연락처를 답장을 쓰고 보내는 데 쓰는 것, 그리고 받은 답장을 다른 곳에 올리거나 팔지 않는 것${free ? '' : ', 위의 환불 기준'}에 동의해요.</span></label>
        <label class="check" for="l-share"><input type="checkbox" id="l-share"><span>선택: 취향상점을 소개할 때 내 질문과 답장을 누구인지 알 수 없게 고쳐서 써도 좋아요. 언제든 그만두라고 말할 수 있어요.</span></label>
        <p class="err" role="alert"></p><button class="btn full">보내기</button></form></section>` : '<section class="read"><p class="lead after">' + (list.length ? '지금은 새 편지를 받지 않아요. 받은 편지에 먼저 답장할게요.' : '답장을 쓸 준비를 하고 있어요. 곧 열게요.') + '</p></section>'}`;
    if (!ready) return;
    keepForm('#letter');
    $('#letter').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, err = $('.err', f), b = $('button', f), v = n => $('#l-' + n).value; err.textContent = '';
      if (preview) return void (err.textContent = NOTE);
      b.disabled = true;
      try { await api('POST', 'api/letters', { amount: offer().price, topic: $('[name=topic]:checked', f).value, ...Object.fromEntries(['now', 'ask', 'tried', 'name', 'contact'].map(n => [n, v(n)])), agree: $('#l-agree').checked, share: $('#l-share').checked }); drop('#letter'); f.outerHTML = '<p class="lead" role="status">잘 받았어요. 천천히 읽고 연락드릴게요.</p>'; }
      catch (x) { err.textContent = x.message; b.disabled = false; }
    });
  }

  function person(p) {
    const k = p.pack, ready = k.count > 0, can = site.open && ready;
    app.innerHTML = `
      ${cover(headline(p) + (p.topic ? '.' : ''), Art.person(p.drawing, 'think'), `<p>${esc(p.line)}</p>`)}
      ${story(p)}<section class="read">${about(p)}</section>
      ${ready ? `<section class="read pack" id="pack">
        <h2>${esc(k.title)}</h2>${k.about ? `<p class="lead pre">${esc(k.about)}</p>` : ''}
        <p class="soft">${[k.fit && `이런 분께: ${esc(k.fit)}`, k.checked && `마지막으로 확인한 때: ${esc(k.checked)}`].filter(Boolean).join('<br>')}</p>
        ${groups(k)}${k.stops ? `<p class="ask">순서대로 걷는다면</p>${stops(k.stops)}` : ''}${k.preview.length ? `${k.stops ? '<p class="ask">먼저 읽어 보기</p>' : ''}${items(k.preview)}` : ''}
        <div class="buy"><h2>${k.stops ? '왜 거기였는지, 가면 무엇을 해야 하는지' : `${k.count - k.preview.length}곳이 더 있습니다`}</h2>${k.stops ? '<p>장소는 그대로 보여 드립니다. 고른 이유와 친구에게만 하는 말은 패키지 안에 있습니다.</p>' : ''}${k.price ? `<p class="price">${won(k.price)}</p>` : ''}
          ${can ? `<form id="order"><div class="two"><label for="o-name">입금자 이름<input id="o-name" required maxlength="30" autocomplete="name"></label>
            <label for="o-contact">연락처<input id="o-contact" required maxlength="80" autocomplete="tel"></label></div>
            <label class="check" for="o-agree"><input type="checkbox" id="o-agree" required><span>입금이 확인되면 전체 목록이 바로 열리고, 열린 뒤에는 단순 변심으로 환불되지 않는다는 점을 확인했습니다.</span></label>
            <p class="err" role="alert"></p><button class="btn full">주문하고 계좌 보기</button></form>` : `<p class="price">${k.price ? '곧 판매를 시작합니다' : '이야기를 쓰는 중입니다'}</p>`}${preview && site.draft ? '<a class="btn" href="#write">내 이야기 이어 쓰기</a>' : ''}
        </div>
      </section>` : invite()}
      <section class="sec end"><a class="go" href="${site.people.length > 1 ? '#people' : '#gifts'}">${site.people.length > 1 ? '다른 사람의 취향 보기' : '귤의 선물들 보기'}</a></section>`;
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
      app.innerHTML = `${cover(esc(p.pack.title), Art.person(p.drawing, 'think'), `<p>${headline(p)} 받은 목록이에요. 이 주소로 언제든 다시 볼 수 있어요.</p>${keep}`)}<section class="read">${p.pack.about ? `<p class="lead pre">${esc(p.pack.about)}</p>` : ''}${items(p.pack.items)}</section><section class="read">${about(p)}</section>`;
    } else app.innerHTML = `<section class="plain narrow">${o.status === 'waiting' ? `
      <h1>입금을 기다리고 있습니다</h1><p>확인되면 바로 이 페이지에 전체 목록이 열립니다. 다시 들어올 수 있도록 주소를 꼭 보관해 주세요.</p>
      <dl class="bank"><dt>패키지</dt><dd>${esc(o.title)}</dd><dt>금액</dt><dd>${won(o.amount)}</dd><dt>계좌</dt><dd class="pre">${esc(o.bank)}</dd><dt>입금자</dt><dd>${esc(o.name)}</dd><dt>주문번호</dt><dd>${esc(o.code)}</dd></dl>
      <div style="display:flex;flex-wrap:wrap;gap:12px"><button class="btn full" type="button" data-again>입금 확인됐는지 보기</button>${keep}</div>`
      : '<h1>취소된 주문입니다</h1>'}<p class="soft pre" style="margin-top:32px">문의: ${esc(o.contact)}</p></section>`;
  }

  function join() {
    app.innerHTML = `${cover('자신을 알리지 않아도 돼요.', Art.person('pear', 'write'), '<p>얼굴도, 본명도, 직업도 밝히지 않아도 됩니다. 오래 좋아해 온 것이 있고 왜 좋은지 말할 수 있다면 그것으로 충분합니다.</p>')}
      <section class="read"><ul class="points"><li><h3>제품은 팔지 않습니다</h3><p>직접 가 보고 겪어 본 것의 목록만 팝니다.</p></li><li><h3>어디까지 말할지는 직접 정합니다</h3><p>별명으로 시작해도 됩니다. 정산에 필요한 정보는 저희만 알고 공개하지 않습니다.</p></li><li><h3>판매액의 80%를 드립니다</h3><p>결제 수수료는 저희가 부담합니다.</p></li></ul></section>
      <section class="read"><h2>이야기를 들려주세요</h2><form id="apply">
        <label for="a-topic">친구들이 나에게 늘 묻는 것<input id="a-topic" required maxlength="30" placeholder="동네 빵집, 도쿄 숙소, 조용한 카페"></label>
        <label for="a-name">부를 이름<input id="a-name" required maxlength="40"><small>별명이어도 됩니다</small></label>
        <label for="a-contact">연락받을 곳<input id="a-contact" required maxlength="100"></label>
        <label for="a-link">취향을 볼 수 있는 곳<input id="a-link" maxlength="300"><small>없으면 비워 두세요</small></label>
        <label for="a-about">왜 그렇게 좋아하게 됐나요<textarea id="a-about" maxlength="1500"></textarea></label>
        <p class="err" role="alert"></p><button class="btn full">보내기</button></form></section>`;
    keepForm('#apply');
    $('#apply').addEventListener('submit', async e => {
      e.preventDefault(); const err = $('.err', e.target), v = n => $('#a-' + n).value; err.textContent = '';
      if (preview) return void (err.textContent = NOTE);
      try { await api('POST', 'api/applies', { topic: v('topic'), name: v('name'), contact: v('contact'), link: v('link'), about: v('about') }); drop('#apply'); e.target.outerHTML = '<p class="lead">잘 받았습니다. 읽어 보고 연락드리겠습니다.</p>'; } catch (x) { err.textContent = x.message; }
    });
  }
  const mem = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  function keepForm(s) { const f = $(s), d = mem.get(s) || {}; for (const e of f.querySelectorAll('input:not([type=checkbox],[type=radio]),textarea')) e.value = d[e.id] || ''; f.addEventListener('input', e => { if (!/checkbox|radio/.test(e.target.type)) d[e.target.id] = e.target.value; mem.set(s, d); }); }
  const drop = s => { try { localStorage.removeItem(s); } catch {} };

  /* 작성지: 지인이 받은 주소로 들어와 직접 씁니다. 쓰는 대로 저장됩니다 */
  const DRAW = Object.fromEntries(Object.entries(Art.KIND).map(([k, v]) => [k, v[0]]));
  const blank = () => ({ icon: '', taste: '', day: '', note: '', name: '', area: '', why: '', tip: '', link: '', open: false });
  let leaving = null;
  async function write(t) {
    let d, saved = null, busy = false, dirty = false, wait, dead = false; const local = 'write-note';
    if (t && !preview) { app.innerHTML = '<section class="plain narrow"><p>작성지를 불러오는 중입니다</p></section>'; try { const r = await api('GET', 'api/write/' + t); d = r.draft; saved = r.saved; } catch (x) { return void ($('.plain').innerHTML = `<h1>작성지를 열 수 없습니다</h1><p>${esc(x.message)}</p>`); } }
    else d = (mem.get(local) || site.draft) ? { ...structuredClone(site.draft || {}), ...mem.get(local) } : { name: '', topic: '', line: '', intro: '', facts: [], drawing: 'tangerine', pack: { title: '', about: '', fit: '', checked: '', price: 0, items: [] } };
    const server = t && !preview; while (d.pack.items.length < 3) d.pack.items.push(blank());
    const f = (id, label, val, o = {}) => `<label for="w-${id}">${label}${o.area ? `<textarea id="w-${id}" data-f="${id}" maxlength="${o.max || 800}" placeholder="${esc(o.ex || '')}">${esc(val)}</textarea>` : `<input id="w-${id}" data-f="${id}" maxlength="${o.max || 80}" placeholder="${esc(o.ex || '')}" value="${esc(val)}"${o.num ? ' inputmode="numeric"' : ''}>`}${o.help ? `<small>${o.help}</small>` : ''}</label>`;
    const itemHtml = (i, n) => `<fieldset class="item"><header><h3>${n + 1}번째 장소</h3><button class="link" type="button" data-del="${n}">지우기</button></header>
      <div class="two">${f(`i.${n}.name`, '이름', i.name, { max: 60 })}${f(`i.${n}.area`, '지역', i.area, { max: 60, ex: '서울 연희동, 런던 킹스크로스' })}</div>
      ${f(`i.${n}.taste`, '어떤 사람이 좋아할까요', i.taste, { max: 60, ex: '새것보다 오래된 것에 마음이 가는 사람', help: '같은 문장을 적은 장소끼리 묶여서 보입니다' })}
      <div class="two">${f(`i.${n}.day`, '언제', i.day, { max: 40, ex: '첫째 날 오후. 코스가 아니면 비워 두세요' })}${f(`i.${n}.note`, '짧은 메모', i.note, { max: 60, ex: '빈티지숍, 첫 식사' })}</div>
      ${f(`i.${n}.why`, '왜 좋아하나요', i.why, { area: 1, ex: '언제 처음 갔는지, 누구와 갔는지, 왜 또 가는지' })}
      ${f(`i.${n}.tip`, '친구에게만 해 주는 말', i.tip, { area: 1, max: 500, ex: '꼭 시킬 것, 피할 시간, 앉을 자리' })}
      ${f(`i.${n}.link`, '지도나 홈페이지 주소', i.link, { max: 400, ex: 'https://' })}
      <div><p>작은 표시</p><div class="pick small">${Object.entries(Art.ICON).map(([k, v]) => `<button type="button" data-icon="${k}" data-n="${n}" aria-label="${v[0]}" title="${v[0]}" aria-pressed="${k === i.icon}">${Art.icon(k)}</button>`).join('')}</div></div>
      <label class="check" for="w-open${n}"><input type="checkbox" id="w-open${n}" data-open="${n}"${i.open ? ' checked' : ''}><span>사기 전에 미리 보여 줘도 되는 곳</span></label></fieldset>`;
    const drawItems = () => { $('#w-items').innerHTML = d.pack.items.map(itemHtml).join(''); };
    app.innerHTML = `<section class="plain narrow"><h1>친구에게 말하듯이 적어 주세요</h1><p>잘 쓴 글보다 평소 말투가 좋습니다. 카톡으로 친구에게 알려 줄 때처럼 쓰면 됩니다. 쓰는 대로 저장되니 여러 번 나눠 적어도 괜찮습니다.</p>
      <div class="form"><div class="two">${f('name', '보여 줄 이름', d.name, { max: 20, help: '별명을 권합니다. 본명은 밝히지 않아도 됩니다' })}${f('topic', '친구들이 나에게 늘 묻는 것', d.topic, { max: 14, ex: '맛집' })}</div>
      ${f('line', '내 취향을 한 줄로', d.line, { help: '예: 건축을 보러 떠나는 1박 2일' })}
      ${f('facts', '내 취향을 믿어도 되는 이유', d.facts.join('\n'), { area: 1, max: 700, help: '한 줄에 하나씩. 얼마나 자주, 오래, 어떻게 좋아해 왔는지 적어 주세요. 직업이나 학교는 그걸 빼면 이 목록이 덜 믿길 때만 적으면 됩니다' })}
      ${f('storyTitle', '이야기 제목', d.storyTitle, { max: 50 })}
      ${f('story', '취향을 믿게 하는 이야기', d.story, { area: 1, max: 2500, help: '무언가에 마음이 움직였던 날을 하나만 적어 주세요. 이미 끝난 전시나 없어진 가게여도 됩니다. 누구나 무료로 읽습니다' })}
      ${f('intro', '어쩌다 이걸 좋아하게 됐나요', d.intro, { area: 1, max: 600 })}
      ${f('unsaid', '말하지 않은 것', d.unsaid, { max: 60, ex: '본명, 하는 일', help: '적어 두면 페이지에 그대로 보입니다. 비워 두어도 됩니다' })}
      <div><p>얼굴 대신 인사할 열매</p><div class="pick">${Object.entries(DRAW).map(([k, v]) => `<button type="button" data-draw="${k}" aria-label="${v}" aria-pressed="${k === d.drawing}">${Art.person(k)}</button>`).join('')}</div></div></div>
      <h2>목록</h2><p>비워 두면 파는 것 없이 소개만 공개됩니다.</p><div class="form">${f('p.title', '제목', d.pack.title, { max: 50, ex: '손님이 오면 데려가는 식당' })}
      ${f('p.about', '이 목록을 어떻게 골랐나요', d.pack.about, { area: 1 })}
      <div class="two">${f('p.fit', '어떤 사람에게 맞을까요', d.pack.fit, { max: 200 })}${f('p.checked', '마지막으로 가 본 때', d.pack.checked, { max: 40, ex: '2026년 12월' })}</div>
      ${f('p.price', '가격(원)', d.pack.price || '', { num: 1, max: 9, help: '정하기 어려우면 비워 두세요' })}
      <label class="check" for="w-route"><input type="checkbox" id="w-route"${d.pack.route ? ' checked' : ''}><span>여행 코스입니다. 순서와 장소 이름, 짧은 메모는 사기 전에도 보여 줍니다</span></label>
      <div id="w-items"></div><button class="btn" type="button" data-add>장소 더하기</button>
      ${server ? `<label class="check" for="w-consent"><input type="checkbox" id="w-consent"${d.consent ? ' checked' : ''}><span>여기 적은 이름, 소개, 목록을 취향상점에 공개하고 판매하는 데 동의합니다. 협찬받은 곳은 없습니다.</span></label>` : ''}</div>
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
      const el = e.target, k = el.dataset.f; if (el.id === 'w-consent') d.consent = el.checked; else if (el.id === 'w-route') d.pack.route = el.checked; else if (el.dataset.open) d.pack.items[el.dataset.open].open = el.checked;
      else if (k === 'facts') d.facts = el.value.split('\n').map(x => x.trim()).filter(Boolean); else if (k === 'p.price') d.pack.price = Number(el.value.replace(/\D/g, ''));
      else if (k?.startsWith('p.')) d.pack[k.slice(2)] = el.value; else if (k?.startsWith('i.')) { const [, n, key] = k.split('.'); d.pack.items[n][key] = el.value; } else if (k) d[k] = el.value; touch();
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
      if (x.draw) { d.drawing = x.draw; for (const q of root.querySelectorAll('[data-draw]')) q.setAttribute('aria-pressed', q === b); touch(); }
      else if (x.icon) { const i = d.pack.items[x.n]; i.icon = i.icon === x.icon ? '' : x.icon; for (const q of b.parentNode.children) q.setAttribute('aria-pressed', q.dataset.icon === i.icon); touch(); }
      else if ('add' in x) { d.pack.items.push(blank()); drawItems(); $(`#w-items .item:last-child input`).focus(); }
      else if (x.del) { const i = d.pack.items[x.del]; if ((i.name || i.why || i.tip) && b.textContent === '지우기') return void (b.textContent = '정말 지우기'); d.pack.items.splice(x.del, 1); drawItems(); touch(); }
      else if ('save' in x) { dirty = true; save(); }
      else if ('copy' in x) copy([`이름: ${d.name}`, `주제: ${d.topic}`, `한 줄: ${d.line}`, `이런 사람:\n${d.facts.map(q => '- ' + q).join('\n')}`, `이야기: ${d.storyTitle || ''}\n${d.story || ''}`, `계기: ${d.intro}`, `말하지 않은 것: ${d.unsaid || ''}`, `그림: ${DRAW[d.drawing]}`, `\n제목: ${d.pack.title}`, `고른 기준: ${d.pack.about}`, `맞는 사람: ${d.pack.fit}`, `확인한 때: ${d.pack.checked}`, `가격: ${d.pack.price || ''}`,
        ...d.pack.items.filter(i => i.name).map((i, n) => `\n${n + 1}. ${i.name} (${[i.day, i.area, i.note].filter(Boolean).join(', ')})${i.open ? ' 미리보기' : ''}\n어떤 사람: ${i.taste || ''}\n이유: ${i.why}\n친구에게만: ${i.tip}\n${i.link}`)].join('\n'));
    });
    leaving = () => { if (dirty) save(); dead = true; };
    window.onbeforeunload = e => { if (server && (dirty || busy)) e.preventDefault(); };
  }
  const copy = s => (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => toast('복사했습니다'), () => toast('복사하지 못했습니다'));

  function route() {
    leaving?.(); leaving = null; window.onbeforeunload = null;
    const id = decodeURIComponent(location.hash.slice(1)), p = site.people.find(x => x.slug === id); let at;
    if (id.startsWith('order-')) order(id.slice(6)); else if (id === 'write' || id.startsWith('write-')) write(id.slice(6)); else if (id === 'join' && site.join) join(); else if (/^letter(-|$)/.test(id)) letter(); else if (/^gifts?(-|$)/.test(id)) at = gifts(id.replace(/^gifts?-?/, '')); else if (p) person(p); else home();
    document.title = p ? `${p.topic} ${p.name} | 취향상점`.trim() : /^gifts?(-|$)/.test(id) ? '귤의 선물들 | 취향상점' : /^letter(-|$)/.test(id) ? '고민 편지 | 취향상점' : '취향상점';
    scrollTo(0, id === 'people' ? $('#s-people').offsetTop : at ? at.offsetTop : 0);
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && 'jump' in a.dataset) { e.preventDefault(); $('#pack').scrollIntoView(); } else if (a && a.hash === location.hash) { e.preventDefault(); route(); }
    const g = e.target.closest('[data-gift]'), give = e.target.closest('[data-give]');
    if (g) { const box = g.closest('.box'); box.querySelectorAll('[data-gift]').forEach(b => b.setAttribute('aria-pressed', b === g)); $('.gift', box).innerHTML = gift(found(g.dataset.gift)[1]); }
    if (give) { const [b, i] = found(give.dataset.give); copy(`${b.title}, 당신에게 건네는 선물\n\n${i.name} (${i.meta})\n\n${i.why}\n\n이렇게 풀어 보세요. ${i.how}${i.note ? '\n\n' + i.note : ''}${preview ? '' : `\n\n${location.origin}${location.pathname}#gift-${i.id}`}`); }
    if (e.target.closest('[data-again]')) route(); if (e.target.closest('[data-copy-link]')) copy(location.href);
  });
  (async () => {
    try { site = await api('GET', 'api/home'); } catch { try { site = await api('GET', 'preview.json'); preview = true; } catch { app.innerHTML = '<section class="plain"><h1>잠시 뒤에 다시 와 주세요</h1></section>'; return; } }
    $('#nav-join').hidden = !site.join;
    $('#biz').textContent = preview ? '공개 전 미리보기입니다.' : [site.business, site.contact && '문의: ' + site.contact].filter(Boolean).join('\n'); route();
  })();
}
