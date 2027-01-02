/* 작성 -> 공개 -> 주문 -> 입금 확인 -> 열람까지, 그리고 유료 글이 새지 않는지 확인합니다 */
const { test, before, after } = require('node:test'), assert = require('node:assert'), { spawn } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const PORT = 3900 + Math.floor(Math.random() * 90), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sf-')); let srv, auth;
const call = async (m, u, b, h = {}) => { const r = await fetch(`http://localhost:${PORT}${u}`, { method: m, headers: { ...h }, body: b && JSON.stringify(b) }); return { s: r.status, b: await r.json().catch(() => null) }; };
before(async () => {
  srv = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT, DATA_DIR: dir, ADMIN_PASSWORD: 'test-password-1' } });
  await new Promise(ok => srv.stdout.on('data', ok));
  auth = { authorization: 'Bearer ' + (await call('POST', '/api/login', { password: 'test-password-1' })).b.token };
});
after(() => { srv.kill(); fs.rmSync(dir, { recursive: true }); });
const item = (n, open) => ({ name: '장소' + n, area: '동네', why: '이유' + n, tip: '비밀팁' + n, link: 'https://example.com/' + n, open });
const draft = { name: '시험', topic: '빵', line: '한 줄', facts: ['하나', '둘'], consent: true, drawing: 'pear', pack: { title: '빵집', price: 9000, items: [item(1, true), item(2), item(3)] } };

test('전체 판매 흐름', async () => {
  assert.equal((await call('GET', '/api/admin')).s, 401);
  assert.equal((await call('POST', '/api/login', { password: 'x' })).s, 401);
  const t = (await call('POST', '/api/admin/people', { slug: 'bread', name: '시험', topic: '빵' }, auth)).b.token;
  assert.equal((await call('POST', '/api/admin/people/1/publish', {}, auth)).s, 400);
  const w = await call('PUT', '/api/write/' + t, { draft, saved: null }); assert.deepEqual(w.b.missing, []);
  assert.equal((await call('PUT', '/api/write/' + t, { draft, saved: null })).s, 409);
  assert.equal((await call('GET', '/api/home')).b.people.length, 0);
  assert.equal((await call('POST', '/api/admin/people/1/publish', {}, auth)).s, 200);
  const home = await call('GET', '/api/home'), raw = JSON.stringify(home.b);
  assert.equal(home.b.people[0].pack.count, 3); assert.ok(raw.includes('비밀팁1')); assert.ok(!raw.includes('비밀팁2') && !raw.includes('장소3') && !raw.includes(t));
  const order = { slug: 'bread', name: '홍', contact: '010', agree: true, amount: 9000 };
  assert.equal((await call('POST', '/api/orders', order)).s, 409);
  await call('PUT', '/api/admin/settings', { bank: '은행 1', business: '상호', contact: 'a@b.c' }, auth);
  assert.equal((await call('POST', '/api/orders', { ...order, agree: false })).s, 400);
  assert.equal((await call('POST', '/api/orders', { ...order, amount: 1 })).s, 409);
  const o = (await call('POST', '/api/orders', order)).b.token;
  const wait = await call('GET', '/api/orders/' + o); assert.equal(wait.b.status, 'waiting'); assert.equal(wait.b.person, undefined); assert.equal(wait.b.bank, '은행 1');
  assert.equal((await call('POST', '/api/admin/orders/1/paid', {})).s, 401);
  assert.equal((await call('POST', '/api/admin/orders/1/paid', {}, auth)).s, 200);
  await call('POST', '/api/admin/people/1/hide', {}, auth);
  const paid = await call('GET', '/api/orders/' + o); assert.equal(paid.b.person.pack.items[2].tip, '비밀팁3');
  assert.equal((await call('GET', '/api/home')).b.people.length, 0);
  assert.equal((await call('POST', '/api/admin/orders/1/cancelled', {}, auth)).s, 200);
  assert.equal((await call('GET', '/api/orders/' + o)).b.person, undefined);
});
test('코스 공개는 순서와 이름까지만 나간다', async () => {
  const t = (await call('POST', '/api/admin/people', { slug: 'trip', name: '시험', topic: '산책' }, auth)).b.token, items = [1, 2, 3].map(n => ({ ...item(n, n === 1), day: '첫째 날', note: '메모' + n, taste: n > 1 ? '걷는 사람' : '', icon: n > 1 ? 'book' : 'x' }));
  await call('PUT', '/api/write/' + t, { saved: null, draft: { ...draft, pack: { ...draft.pack, route: true, items } } });
  const id = (await call('GET', '/api/admin', null, auth)).b.people.find(p => p.slug === 'trip').id; await call('POST', `/api/admin/people/${id}/publish`, {}, auth);
  const p = (await call('GET', '/api/home')).b.people.find(x => x.slug === 'trip'), raw = JSON.stringify(p);
  assert.deepEqual(p.pack.stops[2], { day: '첫째 날', name: '장소3', note: '메모3', taste: '걷는 사람', icon: 'book' }); assert.equal(p.pack.stops[0].icon, ''); assert.deepEqual(p.pack.tastes, ['걷는 사람']); assert.ok(!raw.includes('비밀팁2') && !raw.includes('이유3') && !raw.includes('example.com/2'));
});
test('위험한 링크와 바깥 파일은 막힌다', async () => {
  const t = (await call('POST', '/api/admin/people', { slug: 'evil', name: 'a', topic: 'b' }, auth)).b.token;
  await call('PUT', '/api/write/' + t, { saved: null, draft: { ...draft, pack: { ...draft.pack, items: [{ name: 'x', why: 'y', link: 'javascript:alert(1)' }] } } });
  assert.equal((await call('GET', '/api/write/' + t)).b.draft.pack.items[0].link, '');
  for (const u of ['/..%2fserver.js', '/%2e%2e/server.js', '/data/sunfleck.db']) assert.equal((await call('GET', u)).s, 404);
  const ap = () => call('POST', '/api/applies', { topic: '차', name: '가', contact: '나' }).then(r => r.s);
  assert.equal(await ap(), 409); await call('PUT', '/api/admin/settings', { join: 'on' }, auth); assert.equal((await call('GET', '/api/home')).b.join, true); assert.equal(await ap(), 200);
});
test('편지 신청부터 답변 지우기까지', async () => {
  const l = { name: '<b>시험</b>', contact: 'a@b.c', topic: '이직', now: '상황', ask: '질문', agree: true, amount: 9900 };
  assert.equal((await call('POST', '/api/letters', l)).s, 400);
  await call('PUT', '/api/admin/settings', { topics: '이직 | 해 봤어요\n\n유학', letterFree: '0' }, auth); assert.deepEqual((await call('GET', '/api/home')).b.topics, [{ name: '이직', about: '해 봤어요' }, { name: '유학', about: '' }]);
  assert.equal((await call('POST', '/api/letters', { ...l, topic: '주식' })).s, 400);
  assert.equal((await call('POST', '/api/letters', { ...l, agree: false })).s, 400); assert.equal((await call('POST', '/api/letters', { ...l, ask: ' ' })).s, 400);
  assert.equal((await call('POST', '/api/letters', { ...l, amount: 1 })).s, 409); assert.equal((await call('POST', '/api/letters', { ...l, status: 'paid' }, { 'x-forwarded-for': '8.8.8.8' })).s, 200);
  const get = async () => (await call('GET', '/api/admin', null, auth)).b.letters[0], x = await get(); assert.equal(x.status, 'new'); assert.equal(x.amount, 9900); assert.equal(x.answers.share, false);
  const go = (s, h = auth) => call('POST', `/api/admin/letters/${x.id}/${s}`, {}, h).then(r => r.s);
  assert.equal(await go('paid', {}), 401); assert.equal(await go('sent'), 409); assert.equal(await go('clear'), 409); assert.equal(await go('paid'), 200); assert.equal(await go('sent'), 200); assert.equal(await go('clear'), 200);
  const y = await get(); assert.equal(y.answers, null); assert.equal(y.contact, ''); assert.equal(y.amount, 9900); assert.ok(y.paid && y.sent);
  await call('PUT', '/api/admin/settings', { bank: '은행 1', business: '상호', contact: 'x', letterPrice: '35,000원', letterFree: '0' }, auth); const h = await call('GET', '/api/home'); assert.equal(h.b.letter.price, 35000); assert.equal(h.b.letters, undefined);
});
test('무료 편지는 정한 수만큼만 받고, 목록이 없으면 소개만 공개한다', async () => {
  const set = o => call('PUT', '/api/admin/settings', { topics: '이직', ...o }, auth), offer = async () => (await call('GET', '/api/home')).b.letter;
  await set({}); assert.deepEqual(await offer(), { free: true, total: 10, left: 10, price: 0 });
  await set({ letterFree: '1' }); const send = () => call('POST', '/api/letters', { topic: '이직', now: 'a', ask: 'b', name: 'c', contact: 'd', agree: true, amount: 0 }, { 'x-forwarded-for': '9.9.9.9' }).then(r => r.s);
  assert.equal(await send(), 200); assert.equal((await offer()).left, 0); assert.equal(await send(), 409);
  const l = (await call('GET', '/api/admin', null, auth)).b.letters[0]; assert.equal(l.amount, 0); await call('POST', `/api/admin/letters/${l.id}/cancelled`, {}, auth); assert.equal(await send(), 200);
  const t = (await call('POST', '/api/admin/people', { slug: 'only', name: '소개만' }, auth)).b.token;
  const w = await call('PUT', '/api/write/' + t, { saved: null, draft: { ...draft, topic: '', pack: { title: '', price: 0, items: [{ name: '', why: '' }] } } }); assert.deepEqual(w.b.missing, []);
  const id = (await call('GET', '/api/admin', null, auth)).b.people.find(p => p.slug === 'only').id; assert.equal((await call('POST', `/api/admin/people/${id}/publish`, {}, auth)).s, 200);
  await set({ bank: 'a', business: 'b', contact: 'c' }); assert.equal((await call('POST', '/api/orders', { slug: 'only', name: 'a', contact: 'b', agree: true, amount: 0 })).s, 404);
});
