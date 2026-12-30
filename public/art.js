/* 얼굴 대신 작은 열매. 가는 갈색 선과 옅은 색 면으로만 그립니다 */
const Art = (() => {
  const INK = '#7a5c3e', PAPER = '#fffaf3', LEAF = '#9dab8a', SKY = '#b6cfdf';
  const leaf = '<path d="M3-39C4-55 17-62 33-58C31-45 18-37 3-39Z" fill="' + LEAF + '"/>', stem = (y, h = 11) => `<path class="l" d="M0 ${y}q1-${h / 2} 4-${h}"/>`;
  /* 열매마다 [이름, 몸통, 얼굴이 놓일 높이] */
  const KIND = {
    tangerine: ['귤', '<ellipse rx="41" ry="39.5" fill="#e0a663"/>' + leaf, -5],
    pear: ['배', '<path d="M0-52C16-52 17-33 25-17C44 4 40 41 0 41C-40 41-44 4-25-17C-17-33-16-52 0-52Z" fill="#d6c78c"/>' + stem(-51), 6],
    chestnut: ['밤', '<path d="M0-44C13-33 42-27 42 6C42 33 22 40 0 40C-22 40-42 33-42 6C-42-27-13-33 0-44Z" fill="#bd9270"/><path d="M-38 22C-20 30 20 30 38 22C32 36 18 40 0 40C-18 40-32 36-38 22Z" fill="#dcc3a3"/>', -5],
    fig: ['무화과', '<path d="M0-52C5-33 43-20 41 9C39 36 19 41 0 41C-19 41-39 36-41 9C-43-20-5-33 0-52Z" fill="#b39aa6"/>' + stem(-50, 8), 5],
    lemon: ['레몬', '<path d="M-52 2C-44 0-42-34 0-35C42-34 44 0 52 2C44 6 42 38 0 39C-42 38-44 6-52 2Z" fill="#ead58a"/>' + leaf.replace('-39', '-34').replace('-39Z', '-34Z'), 0],
    acorn: ['도토리', '<path d="M-34-12C-36 20-18 38 0 44C18 38 36 20 34-12Z" fill="#d6b487"/><path d="M-41-10C-40-34-20-42 0-42C20-42 40-34 41-10C20-4-20-4-41-10Z" fill="#a58563"/>' + stem(-41, 9), 9],
    pea: ['완두', '<ellipse rx="40" ry="39" fill="#b3c099"/><path class="l" d="M0-38C-1-48 4-56 12-56M1-46C-4-54-12-54-15-49"/>', -5],
    plum: ['자두', '<ellipse rx="41" ry="39" fill="#cf968c"/>' + leaf + '<path class="l" d="M-3-38C-7-30-7-24-5-20" opacity=".45"/>', 0],
  };
  const face = (y, glasses) => `<g transform="translate(0 ${y})"><circle cx="-11.5" cy="-2" r="2.7" fill="${INK}"/><circle cx="11.5" cy="-2" r="2.7" fill="${INK}"/><path class="l" d="M-9 9Q0 17 9 9"/>${glasses ? '<path class="l" d="M-20-2a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M3-2a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M-3-3Q0-5 3-3"/>' : ''}</g>`;
  const LEGS = '<path class="l" d="M-12 38Q-13 48-14 55L-20 56M12 38Q13 48 14 55L20 56"/>', arms = (l, r) => `<path class="l" d="M-38 4L${l}M38 4L${r}"/>`;
  const one = (k, x, y, a = arms('-55 12', '55 12'), g) => { const [, body, h] = KIND[k] || KIND.tangerine; return `<g transform="translate(${x} ${y})">${a}${LEGS}<g class="body">${body}</g>${face(h, g)}</g>`; };
  const cloud = (x, y) => `<g transform="translate(${x} ${y})"><path class="l" d="M-30 10C-46 8-44-14-28-13C-24-28-4-28 2-19C14-29 32-20 30-8C46-6 42 14 27 12C20 23 4 22-1 15C-10 24-27 21-30 10Z" fill="${PAPER}"/><g fill="${INK}"><circle cx="-14" cy="-1" r="2.6"/><circle cy="-2" r="2.6"/><circle cx="14" cy="-1" r="2.6"/></g></g>`;
  const book = (x, y) => `<g transform="translate(${x} ${y})"><path class="l" fill="${PAPER}" d="M0-14C-12-22-28-22-40-17L-46 18C-32 13-14 14-2 21C10 13 28 12 44 17L38-18C26-22 10-21 0-14ZM0-14L-2 21"/><path class="l" d="M-31-7Q-20-10-10-6M-33 3Q-21 0-11 4M11-6Q22-10 31-7M10 4Q22 0 33 3"/></g>`;
  const svg = (w, h, s, label = '') => `<svg class="art" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${s}</svg>`;
  const POSE = {
    stand: k => svg(150, 150, one(k, 75, 78)),
    think: k => svg(300, 210, one(k, 110, 130, arms('-58 16', '56-20')) + `<circle class="l" cx="172" cy="96" r="3.4"/><circle class="l" cx="183" cy="80" r="5"/>` + cloud(204, 42) + book(222, 166)),
    write: k => svg(300, 200, `<path class="l" fill="${PAPER}" d="M34 104C62 94 92 104 124 92L154 146C122 158 92 146 62 160Z"/><path class="l" d="M58 114Q84 108 112 110M66 128Q92 122 122 124M74 142Q90 138 104 139"/><path class="l" fill="${PAPER}" d="M122 134L125 119L156 52L167 57L136 124ZM125 119L136 124M152 61L163 66"/>` + one(k, 210, 112, arms('-58-8', '54 20'))),
    work: k => svg(300, 210, `<g transform="translate(150 84)"><g class="body">${(KIND[k] || KIND.tangerine)[1]}</g>${face((KIND[k] || KIND.tangerine)[2] - 6, 1)}<path class="l" d="M-37 14L-46 40M37 14L46 40"/></g><path class="l" d="M88 116Q88 111 93 111L207 111Q212 111 212 116L206 166L94 166Z" fill="${SKY}"/><path class="l" d="M36 167L264 166M56 167L55 204M244 167L245 204"/><path class="l" fill="${PAPER}" d="M226 142L227 160Q228 165 233 165L244 165Q249 165 250 160L251 142ZM251 146Q261 146 260 153Q259 159 250 158"/>`),
  };
  const trio = () => svg(440, 200, one('tangerine', 82, 120, arms('-56-12', '56-12')) + `<circle class="l" cx="56" cy="62" r="3.2"/><circle class="l" cx="48" cy="50" r="4.6"/>`.replace(/cx="(\d+)"/g, (m, x) => `cx="${+x - 6}"`) + `<g transform="translate(48 24) scale(.82)">${cloud(0, 0)}</g>` + one('pear', 220, 120, undefined, 1) + one('chestnut', 350, 120, arms('-55 14', '46 26')) + book(394, 150));
  /* 장소 옆에 붙는 작은 표시 */
  const ICON = {
    book: ['책', '<path d="M24 14C18 9 10 9 5 11L5 36C11 34 18 34 24 39C30 34 37 34 43 36L43 11C38 9 30 9 24 14ZM24 14L24 39"/>'],
    cup: ['차와 커피', '<path d="M8 17L36 17C36 29 32 37 22 37C12 37 8 29 8 17ZM36 20C44 18 45 29 34 29M12 42L33 42"/>'],
    bowl: ['식사', '<path d="M6 23L42 23C41 34 35 40 24 40C13 40 7 34 6 23ZM28 22L38 5M33 22L43 8"/>'],
    house: ['집과 숙소', '<path d="M5 24L24 8L43 24M10 21L10 40L38 40L38 21M20 40L20 29L28 29L28 40"/>'],
    moon: ['밤', '<path d="M32 9C18 9 10 20 13 31C16 41 29 44 38 35C25 35 21 19 32 9ZM39 12L39 18M36 15L42 15"/>'],
    music: ['음악', '<path d="M18 35L18 12L38 8L38 31M18 35A5 4.4 0 1 1 17 32M38 31A5 4.4 0 1 1 37 28"/>'],
    dress: ['옷과 물건', '<path d="M24 19C24 14 30 15 29 10C28 6 20 6 20 11M24 19L44 32C46 35 44 37 41 37L7 37C4 37 2 35 4 32Z"/>'],
    frame: ['전시와 그림', '<path d="M7 11L41 10L42 38L8 39ZM13 33L21 22L28 30L32 26L37 32M31 17A2 2 0 1 0 31.1 17"/>'],
    film: ['영화', '<path d="M7 19L41 18L42 40L8 41ZM7 19L6 12L39 6L40 12ZM15 10L18 17M25 8L28 15M20 25L20 35L30 30Z"/>'],
    letter: ['편지', '<path d="M6 13L42 12L43 37L7 38ZM6 13L25 28L42 12"/>'],
    hand: ['만들기', '<path d="M8 40L32 14M32 14C31 8 37 4 41 7C45 11 40 17 34 16ZM8 40C16 44 20 34 27 38C33 41 37 38 41 33"/>'],
    walk: ['산책', '<path d="M24 41C14 30 11 25 11 19C11 5 37 5 37 19C37 25 34 30 24 41ZM24 15A4 4 0 1 0 24.1 15"/>'],
  };
  return { KIND, ICON, trio, person: (k, pose = 'stand') => POSE[pose](k), icon: n => ICON[n] ? `<svg class="icon" viewBox="0 0 48 48" aria-hidden="true">${ICON[n][1]}</svg>` : '' };
})();
