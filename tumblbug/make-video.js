// 제작 과정 영상: node tumblbug/make-video.js <프레임 폴더>
// 그림 도구(make-images.js)의 그리기 함수를 그대로 가져와 한 장면씩 움직여요.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, 'make-images.js'), 'utf8').replace(/\(async \(\) => \{[\s\S]*$/, '');
const ctx = { require, process: { argv: [] }, console, IM: null };
vm.createContext(ctx);
vm.runInContext(src + '\n;this.lib={defs,whole,shellInside,put,page,haloAt,clay,CUP};this.next=()=>++seq;', ctx);
const { whole, shellInside, put, page, haloAt, clay, defs } = ctx.lib;
const { chromium } = require('playwright');
const OUT = process.argv[2];
const S = 1080, FPS = 30;

// 흙 띠를 한 줄씩 따로 그려, 아래부터 하나씩 쌓이게
function coilRows() {
  const n = ctx.next(); let rows = '';
  for (let i = 0; i < 9; i++) {
    const y = 262 - i * 20, t = i / 12;
    const half = 50 - Math.sin(t * Math.PI * 1.1) * 4 + (i > 4 ? (i - 4) * 9 : 0);
    rows += `<rect class="row" data-i="${i}" x="${100 - half}" y="${y - 10}" width="${half * 2}" height="18" rx="9" fill="#f3ecdf"/>`;
  }
  return `<svg viewBox="-90 -40 380 330" overflow="visible">${defs(n)}<g filter="url(#cut${n})">${rows}</g></svg>`;
}
const kiln = `<svg viewBox="0 0 200 200"><rect x="30" y="40" width="140" height="140" rx="22" fill="#e6dccb" stroke="#cbbfa9" stroke-width="3"/><rect x="52" y="64" width="96" height="78" rx="14" fill="#5a4a3a"/>
  <rect id="kglow" x="52" y="64" width="96" height="78" rx="14" fill="#f2a64a" opacity=".25"/>
  <g id="flame" style="transform-origin:100px 142px"><path d="M78,142 C74,120 92,112 86,92 C102,104 106,96 104,84 C120,100 126,122 122,142 Z" fill="#f2b65a"/><path d="M90,142 C88,128 98,122 96,110 C106,120 112,130 110,142 Z" fill="#ffe2a0"/></g>
  <circle cx="100" cy="162" r="6" fill="#b9ab94"/><rect x="88" y="18" width="24" height="24" rx="6" fill="#d9cdb9"/></svg>`;

const steps = [
  ['흙 고르기', '한 덩이 흙을 골라 반죽해요'],
  ['손으로 쌓아 빚기', '틀 없이 한 바퀴씩 쌓아 올려요'],
  ['다듬고 말리기', '손끝으로 결을 다듬고 천천히 말려요'],
  ['곧게 반으로 나누기', '나눈 자리는 매끈하게 다듬어요'],
  ['가마에서 굽기', '나눈 두 쪽을 함께 단단하게 구워요'],
  ['전구 달고 켜기', 'KC 인증 부품으로 조립하고 검사해요'],
];
const DUR = 2.8, END = 3.6, TOTAL = steps.length * DUR + END;
const B = 700; // 그림 바닥
const body = `
<div id="halo" class="halo" style="opacity:0;background:${haloAt(540, 380, 560, .8)}"></div>
<div class="abs" style="left:0;top:70px;width:${S}px;text-align:center;font-size:30px;font-weight:400;color:#8a7d6b">이렇게 만들어요</div>
<div id="s0" class="abs sc"><div id="clay" class="abs" style="left:390px;top:440px;width:300px;height:200px">${clay}</div></div>
<div id="s1" class="abs sc">${put(coilRows(), 540, B, 380)}</div>
<div id="s2" class="abs sc"><div id="c2a">${put(coilRows(), 540, B, 380)}</div><div id="c2b">${put(whole(false), 540, B, 380)}</div></div>
<div id="s4" class="abs sc"><div id="kiln" class="abs" style="left:390px;top:330px;width:300px;height:300px">${kiln}</div></div>
<div id="s3" class="abs sc"><div id="hl" class="abs" style="left:0;top:0;width:${S}px;height:${S}px"><div id="hlA" class="abs" style="inset:0">${put(whole(false), 540, B, 380)}</div><div id="hlB" class="abs" style="inset:0;opacity:0">${put(shellInside(), 540, B, 380)}</div></div><div id="hr" class="abs" style="left:0;top:0;width:${S}px;height:${S}px">${put(whole(false), 540, B, 380)}</div></div>
<div id="s5" class="abs sc"><div id="off5">${put(whole(false), 540, B, 380)}</div><div id="on5" style="opacity:0">${put(whole(true), 540, B, 380)}</div></div>
<div id="s6" class="abs sc">${put(whole(true), 400, B, 340)}${put(whole(true), 680, B, 340)}
  <div class="abs" style="left:0;top:${B + 60}px;width:${S}px;text-align:center;font-size:44px;font-weight:400;line-height:1.45">세상에 하나뿐인 조명,<br>열심히 빚어 반으로 나눠요</div></div>
<div id="cap" class="abs" style="left:0;top:${B + 60}px;width:${S}px;text-align:center">
  <div style="display:flex;justify-content:center;align-items:center;gap:16px"><span id="num" style="width:48px;height:48px;border-radius:50%;background:#c9a44c;color:#fff;font-size:26px;font-weight:500;line-height:48px;text-align:center"></span><span id="tt" style="font-size:46px;font-weight:400"></span></div>
  <div id="dd" style="font-size:26px;font-weight:300;color:#6f665b;margin-top:16px"></div></div>
<div id="dots" class="abs" style="left:0;top:${S - 90}px;width:${S}px;display:flex;justify-content:center;gap:14px">${steps.map((_, i) => `<i data-i="${i}" style="width:10px;height:10px;border-radius:50%;background:#c4b8a6"></i>`).join('')}</div>
<style>.sc{inset:0;opacity:0}</style>
<script>
const steps=${JSON.stringify(steps)},DUR=${DUR},TOTAL=${TOTAL};
const cl=(x)=>Math.max(0,Math.min(1,x)),ease=(x)=>{x=cl(x);return x*x*(3-2*x)},$=(id)=>document.getElementById(id);
window.setT=(t)=>{
  const k=Math.min(steps.length,Math.floor(t/DUR)), u=t-k*DUR, p=u/DUR;
  for(let i=0;i<=steps.length;i++){
    const a=i*DUR, b=(i+1)*DUR+(i==steps.length?99:0);
    $('s'+i).style.opacity=Math.min(ease((t-a)/.45), i==steps.length?1:1-ease((t-b+.45)/.45));
  }
  // 글
  const capOp = k<steps.length ? Math.min(ease(u/.4), 1-ease((u-DUR+.35)/.35)) : 0;
  $('cap').style.opacity=capOp;
  if(k<steps.length){ $('num').textContent=k+1; $('tt').textContent=steps[k][0]; $('dd').textContent=steps[k][1]; }
  document.querySelectorAll('#dots i').forEach((d,i)=>{d.style.background=i==k?'#c9a44c':'#c4b8a6';d.style.transform=i==k?'scale(1.3)':'none'});
  $('dots').style.opacity=k<steps.length?1:1-ease((t-steps.length*DUR)/.5);
  // 1 흙: 떨어져 살짝 눌림
  {const q=ease((t-.1)/.7), sq=Math.sin(cl((t-.75)/.4)*Math.PI)*.08;
   $('clay').style.transform='translateY('+(-120*(1-q))+'px) scale('+(1+sq)+','+(1-sq)+')'; $('clay').style.transformOrigin='50% 100%';}
  // 2 쌓기: 아래부터 한 줄씩
  {const u1=t-DUR; document.querySelectorAll('#s1 .row').forEach(r=>{const i=+r.dataset.i,q=ease((u1-.2-i*.2)/.25);r.style.opacity=q;r.style.transform='translateY('+(-14*(1-q))+'px)'});}
  // 3 다듬기: 쌓은 흙이 매끈한 조명으로
  {const q=ease((t-2*DUR-.6)/1.1); $('c2a').style.opacity=1-q; $('c2b').style.opacity=q;}
  // 4 가마: 불꽃이 일렁여요
  {const u3=t-4*DUR, f=1+Math.sin(u3*13)*.06+Math.sin(u3*7.3)*.05;
   $('flame').style.transform='scale('+(1+Math.sin(u3*9)*.04)+','+f+')'; $('kglow').style.opacity=.25+.15*Math.sin(u3*11);}
  // 5 나누기: 하나가 곧게 둘로, 나눈 면이 보여요
  {const u4=t-3*DUR, q=ease((u4-.7)/1.0); $('hl').style.transform='translateX('+(-170*q)+'px)'; $('hr').style.transform='translateX('+(170*q)+'px)';
   $('hlB').style.opacity=ease((u4-.9)/.8); $('hlA').style.opacity=1-ease((u4-.9)/.8);}
  // 6 켜기: 딸깍, 바로 켜지고 빛이 번져요
  {const u5=t-5*DUR, on=u5>1.0?1:0, bloom=ease((u5-1.0)/.5);
   $('on5').style.opacity=on; $('off5').style.opacity=1-on;
   $('halo').style.opacity = k==5 ? on*(.35+.65*bloom) : (k>5?1:0);
   document.body.style.background = (k==5&&on)||k>5 ? '#e5d8bf' : '#ddd6ca';}
};
</script>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: S, height: S }, deviceScaleFactor: 1 });
  await p.setContent(page(S, S, body), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const N = Math.round(TOTAL * FPS);
  for (let f = 0; f < N; f++) {
    await p.evaluate((t) => window.setT(t), f / FPS);
    await p.screenshot({ path: `${OUT}/${String(f).padStart(4, '0')}.png` });
  }
  await b.close(); console.log(N, 'frames');
})();
