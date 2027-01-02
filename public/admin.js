/* 관리 화면: 사람 추가, 작성지 주소 보내기, 공개, 입금 확인, 응모, 판매 정보 */
{
  const $ = s => document.querySelector(s), app = $('#app'), esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), won = n => Number(n || 0).toLocaleString('ko-KR') + '원';
  const day = s => s ? new Date(s).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '아직 없음';
  let key = sessionStorage.getItem('sf-admin') || '', timer;
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 4000); };
  async function api(method, url, body) { const r = await fetch('/api/' + url, { method, headers: { Authorization: 'Bearer ' + key }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || '문제가 생겼습니다'), { s: r.status }); return d; }
  function login() {
    app.innerHTML = '<section class="plain narrow"><h1>관리</h1><form id="login" style="margin-top:32px"><label for="pw">비밀번호<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn full">들어가기</button></form></section>';
    $('#login').onsubmit = async e => { e.preventDefault(); try { key = (await api('POST', 'login', { password: $('#pw').value })).token; sessionStorage.setItem('sf-admin', key); draw(); } catch (x) { toast(x.message); } };
  }
  const LSTATUS = { new: '새 신청', paid: '답장 쓰는 중', sent: '보냄', cancelled: '취소' }, ASK = { topic: '주제', now: '지금 상황', ask: '가장 궁금한 것', tried: '해 봤거나 생각한 방법' };
  /* 복사하는 글에는 이름과 연락처를 넣지 않습니다 */
  const answers = a => Object.entries(ASK).filter(([k]) => a[k]).map(([k, t]) => `${t}\n${a[k]}`).join('\n\n');
  let letters = [];
  const STATUS = { waiting: '입금 대기', paid: '입금 확인', cancelled: '취소' };
  async function draw() {
    let d; try { d = await api('GET', 'admin'); } catch (x) { if (x.s === 401) return login(); return toast(x.message); }
    const who = id => d.people.find(p => p.id === id)?.name || '', wait = d.orders.filter(o => o.status === 'waiting'), fresh = d.letters.filter(l => l.status === 'new').length, due = d.letters.filter(l => l.status === 'paid').length; letters = d.letters;
    app.innerHTML = `<section class="plain narrow"><h1>관리</h1><p>새 고민 편지 ${fresh}통, 써야 할 답장 ${due}통, 입금 대기 ${wait.length}건${d.settings.bank && d.settings.business && d.settings.contact ? '' : '. 아래 판매 정보를 모두 채워야 주문을 받을 수 있습니다'}</p>
      <h2>사람</h2><ul class="rows">${d.people.map(p => { const s = d.sales.find(x => x.person === p.id); return `<li><div><h3>${[p.topic, p.name].filter(Boolean).map(esc).join(', ')}</h3>
        <p class="soft">${p.shown ? p.price ? '판매 중' : '소개 공개 중' : '비공개'}${p.live && p.changed ? ', 공개 안 된 수정이 있음' : ''}. 항목 ${p.items}개, ${won(p.price)}. 마지막 작성 ${day(p.saved)}</p>
        ${p.missing.length ? `<p>남은 것: ${esc(p.missing.join(', '))}</p>` : ''}${s ? `<p>판매 ${s.n}건 ${won(s.sum)}, ${esc(p.name)} 몫 80% ${won(Math.floor(s.sum * .8))}</p>` : ''}</div>
        <div class="acts"><button class="link" data-copy="/#write-${esc(p.token)}">작성지 주소 복사</button>${!p.missing.length && (!p.shown || p.changed) ? `<button class="link" data-post="people/${p.id}/publish">${p.shown ? '수정 내용 공개' : p.price ? '판매 시작' : '소개 공개'}</button>` : ''}${p.shown ? `<button class="link" data-post="people/${p.id}/hide">내리기</button>` : ''}</div></li>`; }).join('')}</ul>
      <form id="add"><h3>사람 추가</h3><div class="two"><label for="n-name">이름<input id="n-name" required maxlength="20"></label><label for="n-topic">주제<input id="n-topic" maxlength="14" placeholder="맛집"><small>비워 두면 이름만 보입니다</small></label></div><label for="n-slug">주소에 쓸 영문<input id="n-slug" required maxlength="30" pattern="[a-z][a-z0-9\\-]+" placeholder="gildong"></label><button class="btn">추가하기</button></form>
      <h2>주문</h2><ul class="rows">${d.orders.map(o => `<li><div><h3>${esc(o.name)}, ${won(o.amount)}</h3><p class="soft">${STATUS[o.status]}. ${esc(who(o.person))}, ${esc(o.title)}. ${esc(o.contact)}. 주문번호 ${esc(o.code)}, ${day(o.created)}</p></div>
        <div class="acts">${o.status === 'waiting' ? `<button class="link" data-post="orders/${o.id}/paid">입금 확인</button>` : ''}${o.status !== 'cancelled' ? `<button class="link" data-copy="/#order-${esc(o.token)}">열람 주소 복사</button><button class="link" data-sure="정말 취소" data-post="orders/${o.id}/cancelled">취소</button>` : ''}</div></li>`).join('') || '<li>아직 없습니다</li>'}</ul>
      <h2>고민 편지</h2><ul class="rows">${d.letters.map(l => `<li><div><h3>${esc(l.name)}, ${l.amount ? won(l.amount) : '무료'}</h3><p class="soft">${LSTATUS[l.status]}. ${l.contact ? esc(l.contact) + '. ' : ''}신청 ${day(l.created)}${l.paid ? `, ${l.amount ? '입금' : '답장 약속'} ${day(l.paid)}` : ''}${l.sent ? `, 보냄 ${day(l.sent)}` : ''}</p>${l.answers ? `<p class="pre">${esc(answers(l.answers))}</p><p class="soft">${l.answers.share ? '소개에 써도 됨 (알아볼 수 없게 고쳐서)' : '공개 금지'}</p>` : '<p class="soft">질문과 연락처를 지웠습니다</p>'}</div>
        <div class="acts">${l.answers ? `<button class="link" data-answers="${l.id}">질문 복사</button>` : ''}${l.status === 'new' ? `<button class="link" data-post="letters/${l.id}/paid">${l.amount ? '입금 확인' : '답장하기로 함'}</button>` : ''}${l.status === 'paid' ? `<button class="link" data-post="letters/${l.id}/sent">답장 보냄</button>` : ''}${l.status === 'new' || l.status === 'paid' ? `<button class="link" data-sure="정말 취소" data-post="letters/${l.id}/cancelled">취소</button>` : l.answers ? `<button class="link" data-sure="정말 지우기" data-post="letters/${l.id}/clear">질문과 연락처 지우기</button>` : ''}</div></li>`).join('') || '<li>아직 없습니다</li>'}</ul>
      <h2>함께하기 응모</h2><ul class="rows">${d.applies.map(a => `<li><div><h3>${esc(a.topic)}, ${esc(a.name)}</h3><p class="soft">${esc(a.contact)} ${esc(a.link)} ${day(a.created)}</p><p class="pre">${esc(a.about)}</p></div></li>`).join('') || '<li>아직 없습니다</li>'}</ul>
      <h2>판매 정보</h2><form id="set"><label for="s-bank">입금받을 계좌<textarea id="s-bank">${esc(d.settings.bank)}</textarea><small>은행, 계좌번호, 예금주. 주문한 사람에게만 보입니다</small></label><label for="s-business">사업자 정보<textarea id="s-business">${esc(d.settings.business)}</textarea><small>상호, 대표자, 사업자등록번호, 통신판매업 신고번호, 주소. 사이트 맨 아래에 보입니다</small></label><label for="s-contact">문의받을 곳<input id="s-contact" value="${esc(d.settings.contact)}"></label><label for="s-topics">고민 편지 주제<textarea id="s-topics" placeholder="주제 | 답할 수 있는 이유">${esc(d.settings.topics)}</textarea><small>한 줄에 하나씩, 주제와 이유를 | 로 나눕니다. 비워 두면 신청을 받지 않습니다</small></label><label for="s-free">무료로 받을 편지 수<input id="s-free" inputmode="numeric" value="${esc(d.settings.letterFree)}" placeholder="10"><small>비워 두면 10통입니다. 다 차면 신청이 저절로 닫힙니다. 0으로 바꾸면 아래 가격으로 받습니다</small></label><label for="s-letter">유료일 때 답장 한 통 가격<input id="s-letter" inputmode="numeric" value="${esc(d.settings.letterPrice)}" placeholder="9,900"><small>비워 두면 9,900원입니다. 이미 받은 신청의 가격은 바뀌지 않습니다</small></label><label class="check" for="s-join"><input type="checkbox" id="s-join"${d.settings.join === 'on' ? ' checked' : ''}><span>함께하기 화면을 열고 응모를 받습니다</span></label><button class="btn full">저장</button></form></section>`;
    const run = (f, ok) => async e => { e.preventDefault(); try { await f(); await draw(); toast(ok); } catch (x) { toast(x.message); } };
    $('#add').onsubmit = run(() => api('POST', 'admin/people', { name: $('#n-name').value, topic: $('#n-topic').value, slug: $('#n-slug').value }), '추가했습니다. 작성지 주소를 복사해 보내세요');
    $('#set').onsubmit = run(() => api('PUT', 'admin/settings', { bank: $('#s-bank').value, business: $('#s-business').value, contact: $('#s-contact').value, letterPrice: $('#s-letter').value, topics: $('#s-topics').value, letterFree: $('#s-free').value.replace(/\D/g, ''), join: $('#s-join').checked ? 'on' : '' }), '저장했습니다');
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.answers) navigator.clipboard.writeText(answers(letters.find(l => l.id === +b.dataset.answers).answers)).then(() => toast('이름과 연락처를 빼고 복사했습니다'), () => toast('복사하지 못했습니다'));
    if (b.dataset.copy) navigator.clipboard.writeText(location.origin + b.dataset.copy).then(() => toast('복사했습니다'), () => toast(location.origin + b.dataset.copy));
    if (b.dataset.post) { if (b.dataset.sure && b.textContent !== b.dataset.sure) return void (b.textContent = b.dataset.sure); try { await api('POST', 'admin/' + b.dataset.post, {}); await draw(); toast('처리했습니다'); } catch (x) { toast(x.message); } }
  });
  key ? draw() : login();
}
