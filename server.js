/* 취향상점 서버. 외부 패키지 없이 Node 22.13 이상에서 동작합니다.
 * 실행: ADMIN_PASSWORD=비밀번호 node server.js
 * 사람 정보, 유료 글, 주문은 DATA_DIR 의 데이터베이스에만 있고 저장소에는 올라가지 않습니다. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const PASSWORD = process.env.ADMIN_PASSWORD || '';
const PUBLIC = path.join(__dirname, 'public');
if (PASSWORD.length < 10) { console.error('ADMIN_PASSWORD 를 열 글자 이상으로 정해 주세요.'); process.exit(1); }

fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'sunfleck.db'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS people(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, token TEXT UNIQUE, draft TEXT NOT NULL, live TEXT, shown INTEGER DEFAULT 0, sort INTEGER DEFAULT 0, saved TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, code TEXT UNIQUE, token TEXT UNIQUE, person INTEGER, title TEXT, amount INTEGER, name TEXT, contact TEXT, status TEXT DEFAULT 'waiting', created TEXT, paid TEXT);
CREATE TABLE IF NOT EXISTS applies(id INTEGER PRIMARY KEY, data TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS letters(id INTEGER PRIMARY KEY, name TEXT, contact TEXT, answers TEXT, amount INTEGER, status TEXT DEFAULT 'new', created TEXT, paid TEXT, sent TEXT);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);`);

const now = () => new Date().toISOString();
const token = () => crypto.randomBytes(24).toString('base64url');
const fail = (code, msg) => Object.assign(new Error(msg), { code });
const text = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const url = v => { v = text(v, 400); return /^https?:\/\//i.test(v) ? v : ''; };

/* 작성지에서 받는 내용은 여기 적힌 항목만 저장됩니다 */
const DRAWINGS = ['tangerine', 'pear', 'chestnut', 'fig', 'lemon', 'acorn', 'pea', 'plum'], ICONS = ['book', 'cup', 'bowl', 'house', 'moon', 'music', 'dress', 'frame', 'walk', 'film', 'letter', 'hand'];
function cleanDraft(d = {}) {
  const p = d.pack || {};
  return {
    name: text(d.name, 20), topic: text(d.topic, 14), drawing: DRAWINGS.includes(d.drawing) ? d.drawing : 'tangerine',
    line: text(d.line, 80), intro: text(d.intro, 600), storyTitle: text(d.storyTitle, 50), story: text(d.story, 2500), unsaid: text(d.unsaid, 60), consent: d.consent === true,
    facts: (Array.isArray(d.facts) ? d.facts : []).slice(0, 8).map(f => text(f, 80)).filter(Boolean),
    pack: {
      title: text(p.title, 50), about: text(p.about, 800), fit: text(p.fit, 200), checked: text(p.checked, 40), route: p.route === true,
      price: Math.max(0, Math.min(1e6, Math.floor(Number(p.price) || 0))),
      items: (Array.isArray(p.items) ? p.items : []).slice(0, 60).map(i => ({ day: text(i.day, 40), name: text(i.name, 60), note: text(i.note, 60), taste: text(i.taste, 60), icon: ICONS.includes(i.icon) ? i.icon : '', area: text(i.area, 60), why: text(i.why, 800), tip: text(i.tip, 500), link: url(i.link), open: i.open === true }))
        .filter(i => i.name || i.why || i.tip || i.note),
    },
  };
}
/* 판매를 시작하기 전에 빠진 것을 알려 줍니다 */
function missing(d) {
  const m = [], i = d.pack.items;
  if (!d.name) m.push('이름'); if (!d.line) m.push('한 줄 소개');
  if (!d.story && d.facts.length < 2) m.push('취향을 믿게 하는 이야기(또는 이유 두 줄)');
  if (!d.consent) m.push('본인의 공개 동의');
  if (!d.pack.title && !i.length) return m;   // 목록을 비워 두면 파는 것 없이 소개만 공개합니다
  if (!d.pack.title) m.push('패키지 제목'); if (d.pack.price < 1000) m.push('가격(1,000원 이상)');
  if (i.length < 3) m.push('항목 세 개 이상'); if (i.some(x => !x.name || !x.why)) m.push('모든 항목의 이름과 이유');
  if (!i.some(x => x.open)) m.push('미리 보여 줄 항목 하나'); if (i.length && i.every(x => x.open)) m.push('유료로 남길 항목');
  return m;
}
/* 손님에게 나가는 모습. 유료 항목은 개수만, 코스 공개(route)를 고르면 순서와 이름까지만 나갑니다.
 * '이런 사람이라면' 문장은 고르는 데 필요하므로 언제나 나갑니다 */
function publicView(row) {
  const { consent, pack, ...who } = JSON.parse(row.live), { items, ...rest } = pack;
  return { slug: row.slug, ...who, pack: { ...rest, count: items.length, tastes: [...new Set(items.map(i => i.taste).filter(Boolean))], preview: items.filter(i => i.open).map(({ open, ...i }) => i), ...(rest.route && { stops: items.map(({ day, name, note, taste, icon }) => ({ day, name, note, taste, icon })) }) } };
}
const setting = k => db.prepare('SELECT v FROM settings WHERE k=?').get(k)?.v || '';
const SETTINGS = ['bank', 'business', 'contact', 'letterPrice', 'topics', 'letterFree', 'join'];
/* 고민 편지의 주제와 가격은 관리 화면에서 적습니다. 주제는 한 줄에 하나씩 '주제 | 답할 수 있는 이유' */
const topics = () => setting('topics').split('\n').map(l => l.split('|')).map(([name, ...r]) => ({ name: text(name, 40), about: text(r.join('|'), 200) })).filter(t => t.name).slice(0, 8);
const letterPrice = () => { const n = Math.floor(Number(setting('letterPrice').replace(/[,원\s]/g, ''))); return n >= 1000 && n <= 1e6 ? n : 9900; };
/* 처음 몇 통은 무료로 받습니다. 다 차면 신청을 닫고, 무료 통수를 0으로 바꾸면 유료로 다시 엽니다 */
const letterOffer = () => {
  const total = setting('letterFree') === '' ? 10 : Math.min(999, Math.floor(Number(setting('letterFree'))) || 0);
  const left = total > 0 ? Math.max(0, total - db.prepare("SELECT COUNT(*) n FROM letters WHERE amount=0 AND status<>'cancelled'").get().n) : 0;
  return { free: total > 0, total, left, price: total > 0 ? 0 : letterPrice() };
};
const byToken = t => db.prepare('SELECT * FROM people WHERE token=?').get(String(t));

/* 관리자 로그인은 서버가 꺼지면 풀립니다 */
const sessions = new Map(), hits = new Map();
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
function limit(req, name, max, mins = 10) {
  const k = name + (req.headers['x-forwarded-for']?.split(',').pop().trim() || req.socket.remoteAddress), t = Date.now();
  const h = (hits.get(k) || []).filter(x => t - x < mins * 6e4);
  if (h.length >= max) throw fail(429, '잠시 뒤에 다시 시도해 주세요');
  h.push(t); hits.set(k, h); if (hits.size > 5000) hits.clear();
}
function admin(req) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!(sessions.get(t) > Date.now())) throw fail(401, '로그인이 필요합니다');
}

const routes = {
  'GET /api/home': () => ({
    people: db.prepare('SELECT * FROM people WHERE shown=1 AND live IS NOT NULL ORDER BY sort,id').all().map(publicView),
    open: !!(setting('bank') && setting('business') && setting('contact')), business: setting('business'), contact: setting('contact'), letter: letterOffer(), topics: topics(), join: setting('join') === 'on',
  }),
  'POST /api/orders': (req, b) => {
    limit(req, 'order', 10);
    if (!setting('bank') || !setting('business') || !setting('contact')) throw fail(409, '아직 판매를 시작하지 않았습니다');
    const p = db.prepare('SELECT * FROM people WHERE slug=? AND shown=1 AND live IS NOT NULL').get(text(b.slug, 60));
    if (!p || !JSON.parse(p.live).pack.items.length) throw fail(404, '판매 중인 패키지가 아닙니다');
    const name = text(b.name, 30), contact = text(b.contact, 80), d = JSON.parse(p.live);
    if (!name || !contact) throw fail(400, '입금자 이름과 연락처를 적어 주세요');
    if (b.agree !== true) throw fail(400, '환불 안내에 동의해 주세요');
    if (b.amount !== d.pack.price) throw fail(409, '가격이 바뀌었습니다. 새로고침한 뒤 다시 주문해 주세요');
    const t = token(), code = crypto.randomInt(100000, 1000000) + '';
    db.prepare('INSERT INTO orders(code,token,person,title,amount,name,contact,created) VALUES(?,?,?,?,?,?,?,?)').run(code, t, p.id, d.pack.title, d.pack.price, name, contact, now());
    return { token: t };
  },
  'GET /api/orders/:t': (req, b, t) => {
    const o = db.prepare('SELECT * FROM orders WHERE token=?').get(t); if (!o) throw fail(404, '주문을 찾을 수 없습니다');
    const out = { code: o.code, title: o.title, amount: o.amount, name: o.name, status: o.status, contact: setting('contact') };
    if (o.status === 'waiting') out.bank = setting('bank');
    if (o.status === 'paid') { const { consent, ...d } = JSON.parse(db.prepare('SELECT live FROM people WHERE id=?').get(o.person).live); out.person = d; }
    return out;
  },
  'POST /api/applies': (req, b) => {
    limit(req, 'apply', 5); if (setting('join') !== 'on') throw fail(409, '지금은 응모를 받지 않습니다');
    const d = { topic: text(b.topic, 30), name: text(b.name, 40), contact: text(b.contact, 100), link: text(b.link, 300), about: text(b.about, 1500) };
    if (!d.topic || !d.name || !d.contact) throw fail(400, '주제, 이름, 연락처를 적어 주세요');
    db.prepare('INSERT INTO applies(data,created) VALUES(?,?)').run(JSON.stringify(d), now()); return { ok: true };
  },
  /* 편지 신청: 돈은 받지 않고 답변만 받습니다. 읽고 나서 직접 연락해 답장할지 알리고, 유료일 때는 입금도 안내합니다 */
  'POST /api/letters': (req, b) => {
    limit(req, 'letter', 5);
    const name = text(b.name, 40), contact = text(b.contact, 100);
    const a = { topic: text(b.topic, 40), now: text(b.now, 1500), ask: text(b.ask, 500), tried: text(b.tried, 1000), share: b.share === true };
    if (!topics().some(t => t.name === a.topic)) throw fail(400, '고민의 주제를 골라 주세요');
    if (!a.now || !a.ask) throw fail(400, '지금 상황과 가장 궁금한 것을 적어 주세요');
    if (!name || !contact) throw fail(400, '부를 이름과 연락받을 곳을 적어 주세요');
    if (b.agree !== true) throw fail(400, '질문을 읽어도 되는지 동의해 주세요');
    const o = letterOffer(); if (o.free && !o.left) throw fail(409, '무료 편지가 모두 찼어요. 지금은 신청을 받지 않아요');
    if (b.amount !== o.price) throw fail(409, '가격이 바뀌었어요. 새로고침한 뒤 다시 보내 주세요');
    db.prepare('INSERT INTO letters(name,contact,answers,amount,created) VALUES(?,?,?,?,?)').run(name, contact, JSON.stringify(a), o.price, now()); return { ok: true };
  },
  'GET /api/write/:t': (req, b, t) => { const p = byToken(t); if (!p) throw fail(404, '작성지를 찾을 수 없습니다'); return { draft: JSON.parse(p.draft), saved: p.saved, live: !!p.live }; },
  'PUT /api/write/:t': (req, b, t) => {
    const p = byToken(t); if (!p) throw fail(404, '작성지를 찾을 수 없습니다');
    if ((b.saved ?? null) !== p.saved) throw fail(409, '다른 곳에서 먼저 고친 내용이 있습니다. 적은 글을 복사해 두고 새로고침해 주세요');
    const d = cleanDraft(b.draft), at = now(); db.prepare('UPDATE people SET draft=?, saved=? WHERE id=?').run(JSON.stringify(d), at, p.id);
    return { saved: at, missing: missing(d) };
  },

  'POST /api/login': (req, b) => { limit(req, 'login', 8); if (!same(b.password, PASSWORD)) throw fail(401, '비밀번호가 다릅니다'); const t = token(); sessions.set(t, Date.now() + 12 * 36e5); return { token: t }; },
  'GET /api/admin': req => {
    admin(req);
    return {
      people: db.prepare('SELECT * FROM people ORDER BY sort,id').all().map(p => { const d = JSON.parse(p.draft); return { id: p.id, slug: p.slug, token: p.token, name: d.name, topic: d.topic, items: d.pack.items.length, price: d.pack.price, saved: p.saved, shown: !!p.shown, live: !!p.live, changed: p.live !== p.draft, missing: missing(d) }; }),
      orders: db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 500').all(),
      sales: db.prepare("SELECT person, COUNT(*) n, SUM(amount) sum FROM orders WHERE status='paid' GROUP BY person").all(),
      applies: db.prepare('SELECT * FROM applies ORDER BY id DESC LIMIT 200').all().map(a => ({ ...JSON.parse(a.data), created: a.created })),
      letters: db.prepare('SELECT * FROM letters ORDER BY id DESC LIMIT 200').all().map(l => ({ ...l, answers: l.answers && JSON.parse(l.answers) })),
      settings: Object.fromEntries(SETTINGS.map(k => [k, setting(k)])),
    };
  },
  'POST /api/admin/people': (req, b) => {
    admin(req); const slug = text(b.slug, 30).toLowerCase(), d = cleanDraft(b);
    if (!/^[a-z][a-z0-9-]+$/.test(slug)) throw fail(400, '주소는 영문 소문자로 적어 주세요');
    if (/^(home|people|gifts?|letter|join|write|order|admin)(-|$)/.test(slug)) throw fail(400, '쓸 수 없는 주소입니다');
    if (!d.name) throw fail(400, '이름을 적어 주세요');
    if (db.prepare('SELECT 1 FROM people WHERE slug=?').get(slug)) throw fail(409, '이미 있는 주소입니다');
    d.consent = false; const t = token(); db.prepare('INSERT INTO people(slug,token,draft) VALUES(?,?,?)').run(slug, t, JSON.stringify(d)); return { token: t };
  },
  'POST /api/admin/people/:id/publish': (req, b, id) => {
    admin(req); const p = db.prepare('SELECT * FROM people WHERE id=?').get(+id); if (!p) throw fail(404, '없는 사람입니다');
    const m = missing(JSON.parse(p.draft)); if (m.length) throw fail(400, '빠진 것: ' + m.join(', '));
    db.prepare('UPDATE people SET live=draft, shown=1 WHERE id=?').run(p.id); return { ok: true };
  },
  'POST /api/admin/people/:id/hide': (req, b, id) => { admin(req); db.prepare('UPDATE people SET shown=0 WHERE id=?').run(+id); return { ok: true }; },
  'POST /api/admin/orders/:id/:s': (req, b, id, s) => {
    admin(req); const from = { paid: ['waiting'], cancelled: ['waiting', 'paid'] }[s]; if (!from) throw fail(404, '없는 주소입니다');
    const o = db.prepare('SELECT * FROM orders WHERE id=?').get(+id); if (!from.includes(o?.status)) throw fail(409, '이미 처리된 주문입니다');
    db.prepare('UPDATE orders SET status=?, paid=CASE WHEN ?=\'paid\' THEN ? ELSE paid END WHERE id=?').run(s, s, now(), o.id); return { ok: true };
  },
  'POST /api/admin/letters/:id/:s': (req, b, id, s) => {
    admin(req); const from = { paid: ['new'], sent: ['paid'], cancelled: ['new', 'paid'], clear: ['sent', 'cancelled'] }[s]; if (!from) throw fail(404, '없는 주소입니다');
    const l = db.prepare('SELECT * FROM letters WHERE id=?').get(+id); if (!from.includes(l?.status)) throw fail(409, '이미 처리된 신청입니다');
    if (s === 'clear') db.prepare("UPDATE letters SET answers=NULL, contact='' WHERE id=?").run(l.id);   // 이름, 금액, 날짜만 남습니다
    else db.prepare(`UPDATE letters SET status=?${s === 'cancelled' ? '' : `, ${s}=?`} WHERE id=?`).run(...(s === 'cancelled' ? [s, l.id] : [s, now(), l.id]));
    return { ok: true };
  },
  'PUT /api/admin/settings': (req, b) => { admin(req); for (const k of SETTINGS) db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, text(b[k], k === 'topics' ? 2000 : 600)); return { ok: true }; },
};
const table = Object.entries(routes).map(([k, fn]) => { const [m, p] = k.split(' '); return [m, new RegExp('^' + p.replace(/:\w+/g, '([\\w-]+)') + '$'), fn]; });

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const HEAD = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
function body(req) {
  return new Promise((ok, no) => {
    const c = []; let n = 0;
    req.on('data', d => { n += d.length; if (n > 3e5) { no(fail(413, '내용이 너무 깁니다')); req.destroy(); } else c.push(d); });
    req.on('end', () => { try { const v = c.length ? JSON.parse(Buffer.concat(c)) : {}; ok(v && typeof v === 'object' ? v : {}); } catch { no(fail(400, '잘못된 요청입니다')); } });
    req.on('error', no);
  });
}
const server = http.createServer(async (req, res) => {
  const send = (code, type, data, extra) => { res.writeHead(code, { ...HEAD, 'Content-Type': type, ...extra }); res.end(data); };
  const p = req.url.split('?')[0];
  try {
    if (p.startsWith('/api/')) {
      for (const [m, re, fn] of table) { const x = m === req.method && re.exec(p); if (x) { const b = m === 'GET' ? {} : await body(req); return send(200, 'application/json; charset=utf-8', JSON.stringify(fn(req, b, ...x.slice(1))), { 'Cache-Control': 'no-store' }); } }
      throw fail(404, '없는 주소입니다');
    }
    const f = path.join(PUBLIC, p === '/' ? 'index.html' : p === '/admin' ? 'admin.html' : path.normalize(decodeURIComponent(p)));
    if (!f.startsWith(PUBLIC + path.sep) || !TYPES[path.extname(f)] || !fs.existsSync(f)) throw fail(404, '없는 주소입니다');
    send(200, TYPES[path.extname(f)], fs.readFileSync(f), { 'Cache-Control': 'no-cache' });
  } catch (e) {
    if (!e.code || typeof e.code !== 'number') { console.error(e); return send(500, 'application/json; charset=utf-8', '{"error":"서버에 문제가 생겼습니다"}'); }
    send(e.code, 'application/json; charset=utf-8', JSON.stringify({ error: e.message }));
  }
});
server.listen(PORT, () => console.log('취향상점 http://localhost:' + PORT));
