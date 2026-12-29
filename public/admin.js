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
  const STATUS = { waiting: '입금 대기', paid: '입금 확인', cancelled: '취소' };
  async function draw() {
    let d; try { d = await api('GET', 'admin'); } catch (x) { if (x.s === 401) return login(); return toast(x.message); }
    const who = id => d.people.find(p => p.id === id)?.name || '', wait = d.orders.filter(o => o.status === 'waiting');
    app.innerHTML = `<section class="plain narrow"><h1>관리</h1><p>입금 대기 ${wait.length}건${d.settings.bank && d.settings.business && d.settings.contact ? '' : '. 아래 판매 정보를 모두 채워야 주문을 받을 수 있습니다'}</p>
      <h2>사람</h2><ul class="rows">${d.people.map(p => { const s = d.sales.find(x => x.person === p.id); return `<li><div><h3>${esc(p.topic)}, ${esc(p.name)}</h3>
        <p class="soft">${p.shown ? '판매 중' : '비공개'}${p.live && p.changed ? ', 공개 안 된 수정이 있음' : ''}. 항목 ${p.items}개, ${won(p.price)}. 마지막 작성 ${day(p.saved)}</p>
        ${p.missing.length ? `<p>남은 것: ${esc(p.missing.join(', '))}</p>` : ''}${s ? `<p>판매 ${s.n}건 ${won(s.sum)}, ${esc(p.name)} 몫 80% ${won(Math.floor(s.sum * .8))}</p>` : ''}</div>
        <div class="acts"><button class="link" data-copy="/#write-${esc(p.token)}">작성지 주소 복사</button>${!p.missing.length && (!p.shown || p.changed) ? `<button class="link" data-post="people/${p.id}/publish">${p.shown ? '수정 내용 공개' : '판매 시작'}</button>` : ''}${p.shown ? `<button class="link" data-post="people/${p.id}/hide">내리기</button>` : ''}</div></li>`; }).join('')}</ul>
      <form id="add"><h3>사람 추가</h3><div class="two"><label for="n-name">이름<input id="n-name" required maxlength="20"></label><label for="n-topic">주제<input id="n-topic" required maxlength="14" placeholder="맛집"></label></div><label for="n-slug">주소에 쓸 영문<input id="n-slug" required maxlength="30" pattern="[a-z][a-z0-9\\-]+" placeholder="gildong"></label><button class="btn">추가하기</button></form>
      <h2>주문</h2><ul class="rows">${d.orders.map(o => `<li><div><h3>${esc(o.name)}, ${won(o.amount)}</h3><p class="soft">${STATUS[o.status]}. ${esc(who(o.person))}, ${esc(o.title)}. ${esc(o.contact)}. 주문번호 ${esc(o.code)}, ${day(o.created)}</p></div>
        <div class="acts">${o.status === 'waiting' ? `<button class="link" data-post="orders/${o.id}/paid">입금 확인</button>` : ''}${o.status !== 'cancelled' ? `<button class="link" data-copy="/#order-${esc(o.token)}">열람 주소 복사</button><button class="link" data-sure data-post="orders/${o.id}/cancelled">취소</button>` : ''}</div></li>`).join('') || '<li>아직 없습니다</li>'}</ul>
      <h2>함께하기 응모</h2><ul class="rows">${d.applies.map(a => `<li><div><h3>${esc(a.topic)}, ${esc(a.name)}</h3><p class="soft">${esc(a.contact)} ${esc(a.link)} ${day(a.created)}</p><p class="pre">${esc(a.about)}</p></div></li>`).join('') || '<li>아직 없습니다</li>'}</ul>
      <h2>판매 정보</h2><form id="set"><label for="s-bank">입금받을 계좌<textarea id="s-bank">${esc(d.settings.bank)}</textarea><small>은행, 계좌번호, 예금주. 주문한 사람에게만 보입니다</small></label><label for="s-business">사업자 정보<textarea id="s-business">${esc(d.settings.business)}</textarea><small>상호, 대표자, 사업자등록번호, 통신판매업 신고번호, 주소. 사이트 맨 아래에 보입니다</small></label><label for="s-contact">문의받을 곳<input id="s-contact" value="${esc(d.settings.contact)}"></label><button class="btn full">저장</button></form></section>`;
    const run = (f, ok) => async e => { e.preventDefault(); try { await f(); await draw(); toast(ok); } catch (x) { toast(x.message); } };
    $('#add').onsubmit = run(() => api('POST', 'admin/people', { name: $('#n-name').value, topic: $('#n-topic').value, slug: $('#n-slug').value }), '추가했습니다. 작성지 주소를 복사해 보내세요');
    $('#set').onsubmit = run(() => api('PUT', 'admin/settings', { bank: $('#s-bank').value, business: $('#s-business').value, contact: $('#s-contact').value }), '저장했습니다');
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) navigator.clipboard.writeText(location.origin + b.dataset.copy).then(() => toast('복사했습니다'), () => toast(location.origin + b.dataset.copy));
    if (b.dataset.post) { if ('sure' in b.dataset && b.textContent !== '정말 취소') return void (b.textContent = '정말 취소'); try { await api('POST', 'admin/' + b.dataset.post, {}); await draw(); toast('처리했습니다'); } catch (x) { toast(x.message); } }
  });
  key ? draw() : login();
}
