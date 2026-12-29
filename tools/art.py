"""images/ 의 목탄 그림과 종이 결을 그립니다. 좌표는 가로 100 x 세로 125.
준비: pip install numpy scipy pillow
실행: python tools/art.py          (전부)
      python tools/art.py cup owl  (고른 것만)
"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G
from multiprocessing import Pool
K, W, H = 10.8, 1080, 1350
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images')
INK = (43, 38, 35)

class Charcoal:
    def __init__(s, seed):
        s.r = np.random.default_rng(seed); s.a = np.zeros((H, W))
        n = lambda q: (lambda z: z / z.std())(G(s.r.standard_normal((H, W)), q))
        g = n(1.15) * .62 + n(2.4) * .5 + n(.6) * .25          # 종이의 오돌토돌한 결
        s.g = np.clip(.5 + g / g.std() * .23, 0, 1)
    def curve(s, P, closed=False, n=16):
        P = np.array(P, float); N = len(P); out = []
        g = lambda k: P[k % N] if closed else P[min(max(k, 0), N - 1)]
        for i in range(N if closed else N - 1):
            a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
            for t in np.linspace(0, 1, n, endpoint=False):
                out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        out.append(P[0] if closed else P[-1]); return np.array(out)
    def lay(s, d):                                               # 눌린 만큼만 결 사이로 묻음
        al = np.clip((d * 1.3 - s.g) * 2.6, 0, 1) * np.clip(.45 + d * .6, 0, .96)
        s.a = 1 - (1 - s.a) * (1 - al)
    def line(s, P, w=1.05, p=.8, straight=False):
        Q = np.array(P, float) if straight else s.curve(P); D = [Q[0]]
        for a, b in zip(Q[:-1], Q[1:]):
            m = max(1, int(np.hypot(*(b - a)) * 4)); D += [a + (b - a) * i / m for i in range(1, m + 1)]
        D = np.array(D); L = len(D)
        nz = lambda q, k: G(s.r.standard_normal(L + 400), q)[200:200+L] * math.sqrt(q * 3.54) * k
        amp = min(1, L / 90); D = D + np.c_[nz(26, .3 * amp), nz(26, .3 * amp)]
        pr = np.clip(p + nz(30, .13) + nz(6, .05), .3, 1); wd = w * K / 2 * np.clip(1 + nz(22, .16), .6, 1.5)
        im = Image.new('L', (W, H)); d = ImageDraw.Draw(im)
        for (x, y), q, f in zip(D * K, wd, pr): d.ellipse((x-q, y-q, x+q, y+q), fill=int(255 * f))
        s.lay(G(np.asarray(im) / 255., 1.7))
    def lines(s, *Ps, **k):
        for P in Ps: s.line(P, **k)
    def ring(s, P, cuts=3, gap=.025, **k):                       # 한 번에 닫지 않고 몇 번에 나눠 그은 윤곽
        Q = s.curve(P, True); n = len(Q); o = int(s.r.integers(n)); Q = np.roll(Q[:-1], o, 0); n -= 1
        for i in range(cuts):
            a, b = int(n * (i / cuts + gap * s.r.random())), int(n * ((i + 1) / cuts - gap * s.r.random()))
            s.line(Q[a:b:6], p=float(np.clip(s.r.normal(.78, .09), .55, .95)), **k)
    def oval(s, x, y, rx, ry, rot=0, w=.035):
        c, q = math.cos(rot), math.sin(rot); P = []
        for i in range(9):
            t = i * 2 * math.pi / 9; m = 1 + s.r.normal(0, w); X, Y = rx*m*math.cos(t), ry*m*math.sin(t); P.append((x+X*c-Y*q, y+X*q+Y*c))
        return P
    def mask(s, P, smooth=True):
        im = Image.new('L', (W, H)); Q = s.curve(P, True) if smooth else np.array(P, float)
        ImageDraw.Draw(im).polygon([tuple(q * K) for q in Q], fill=255); return np.asarray(im) / 255.
    def rub(s, P, p=.52, ang=.1, soft=9, smooth=True, fade=None): # 눕혀 문지른 면
        m = G(s.mask(P, smooth), soft); yy, xx = np.mgrid[0:H, 0:W]; v = -xx*math.sin(ang) + yy*math.cos(ang) + G(s.r.standard_normal((H, W)), 30) * 300
        b = G(s.r.standard_normal(4000), 3.2); b = b / b.std(); d = m * (p + b[(v.astype(int)) % 4000] * .07)
        if fade: x0, y0, x1, y1 = [q * K for q in fade]; t = ((xx-x0)*(x1-x0)+(yy-y0)*(y1-y0)) / ((x1-x0)**2+(y1-y0)**2); d = d * np.clip(1 - t, 0, 1)
        s.lay(d)
    def wipe(s, P, smooth=True): s.a = s.a * (1 - G(s.mask(P, smooth), 1.5))
    def dot(s, x, y, r=1.1): s.rub(s.oval(x, y, r, r * .95), p=.95, soft=2.5)

# 그림마다 주인공 하나, 꼭 필요한 선만
B = 1.6
def rabbit(s):                       # 깨어 있는 토끼
    s.line([(33,92),(27,80),(30,67),(39,60),(35,42),(37,28),(43,31),(46,45),(47,58)], w=B, p=.86)
    s.line([(53,58),(55,44),(60,29),(66,30),(65,45),(61,60),(70,68),(73,80),(67,92)], w=B, p=.8)
    s.dot(41,76,1.9); s.dot(59,76,1.9); s.dot(50,82,1.3)
def snail(s):                      # 두 칸, 달팽이
    s.line([(8,100),(8.4,82),(58,81.4),(58.3,63),(94,62.4)], w=B, p=.86, straight=True)
    s.line([(29+.78*t*math.cos(t+.2), 67.6+.76*t*math.sin(t+.2)) for t in np.linspace(1, 14.2, 44)], w=1.35, p=.84)
    s.line([(18,79),(42,79),(48,74),(48.6,66)], w=B, p=.86); s.dot(48.7,63.4,1.3)
def bear(s):                      # 곰과 밥그릇
    s.line([(29,71),(26,59),(30,47),(27,38),(34,33),(41,39),(50,37.6),(59,39),(66,33),(73,38),(70,47),(74,59),(71,71)], w=B, p=.86)
    s.dot(41,54,1.8); s.dot(59,54,1.8); s.rub(s.oval(50,61.5,3.6,2.4), p=.95, soft=3)
    s.line([(24,77),(76,76.6)], w=B, p=.92); s.line([(27,78),(33,92),(43,98),(57,98),(67,92),(73,78)], w=B, p=.8)
def gull(s):                         # 수평선과 갈매기
    s.line([(3,76),(31,75.6)], w=B, straight=True, p=.8); s.line([(75,75.6),(97,76)], w=B, straight=True, p=.72)
    s.line([(45,66),(46,55),(40,50),(34,55),(34,67),(39,81),(52,87),(66,80),(76,65)], w=B, p=.86); s.line([(45,66),(57,71),(76,65)], w=B, p=.78)
    s.dot(40,57,1.4); s.line([(33.6,59.6),(25.6,62.4)], w=2.4, p=.92); s.line([(47,88),(46.6,100)], w=1.4); s.line([(56,87),(56.4,100)], w=1.4)
def cup(s):                         # 잔 하나, 김 한 줄
    s.line([(24,66),(76,65.6)], w=B, straight=True, p=.9); s.line([(25,67.4),(29,84),(39,95),(61,95),(71,84),(75,67.4)], w=B, p=.82); s.line([(76,70),(86,69),(87.6,78),(81,84),(72.6,83)], w=B, p=.78)
    s.line([(49,57),(52.6,50),(46,43),(50,34)], w=B, p=.66)
def fox(s):                       # 책 위에서 자는 여우
    s.line([(12,84),(88,83.6)], w=B, straight=True, p=.9); s.rub([(14,85),(86,85),(86,96),(14,96)], p=.62, ang=.03, soft=5, smooth=False); s.line([(12,97.4),(88,97)], w=B, straight=True, p=.86)
    s.line([(22,71),(21,55),(29,62),(38,62),(46,55),(45,71),(40,79),(33,82),(26,79),(22,71)], w=B, p=.86)
    s.line([(28,71),(30,72.6),(32,71)], w=1.2); s.line([(36,71),(38,72.6),(40,71)], w=1.2); s.dot(34,77,1.4)
    s.line([(48,64),(60,59),(73,65),(79,81)], w=B, p=.8)
def flower(s):                      # 꽃 한 송이
    s.line([(50,66),(50.8,103)], w=B, p=.86); s.line([(50.6,94),(36,80)], w=B); s.line([(50.8,90),(65,75)], w=B, p=.74)
    for i in range(5):
        t = i * 1.257 - 1.57; s.ring(s.oval(50+math.cos(t)*11, 47+math.sin(t)*11, 7.2, 6.8), 1, w=B)
    s.dot(50, 47, 3.4)
def chair(s):                       # 의자
    s.line([(33,30),(34,72)], w=B, p=.86); s.line([(33,31),(49,27),(66,31)], w=B, p=.9); s.line([(66.4,32),(66,71)], w=B, p=.76)
    s.rub([(36,38),(63,38),(63,54),(36,54)], p=.6, ang=.05, soft=6, smooth=False)
    s.line([(29,73),(71,72.4)], w=2.2, p=.92, straight=True); s.line([(32,75),(28.4,103)], w=B); s.line([(68,74.6),(72,103)], w=B, p=.8)
def owl(s):                         # 부엉이
    s.line([(30,96),(26,74),(28,52),(29,36),(40,44),(50,45),(60,44),(71,36),(72,52),(74,74),(70,96)], w=B, p=.86)
    s.ring(s.oval(41,57,6.6,6.4,w=.02), 2, w=1.3); s.ring(s.oval(59,57,6.6,6.4,w=.02), 2, w=1.3); s.dot(41.6,57,2.2); s.dot(58.4,57,2.2)
    s.line([(48,64),(50,69),(52,64)], w=1.5, straight=True, p=.92); s.line([(20,98),(80,97.6)], w=2, p=.92, straight=True)
    s.rub([(40,78),(60,78),(57,92),(43,92)], p=.42, soft=12)
def bowl(s):                        # 밥 한 그릇
    s.line([(23,68),(77,67.6)], w=B, straight=True, p=.9); s.line([(25,69.4),(31,86),(41,95),(59,95),(69,86),(75,69.4)], w=B, p=.82)
    s.line([(31,66),(39,57),(50,54.6),(61,57),(69,66)], w=B, p=.74); s.line([(18,103),(80,100)], w=1.5, straight=True, p=.86)
def tangerine(s):                   # 귤 하나
    s.ring(s.oval(50,66,23,21.5,w=.018), 2, w=B); s.line([(50,44.6),(51,38)], w=B, p=.9)
    s.line([(51,39),(57,31),(68,31),(62,39),(51,39.6)], w=B, p=.84); s.dot(42.6,63,1.8); s.dot(57.4,63,1.8); s.line([(44,71),(50,75),(56,71)], w=B, p=.86)
    s.line([(43,88),(42.4,99),(38.6,99.4)], w=B, p=.84); s.line([(57,88),(57.6,99),(61.4,99.4)], w=B, p=.8); s.line([(27,66),(18,60)], w=B, p=.8); s.line([(73,66),(82,59)], w=B, p=.84)
def back(s):                        # 등을 보이고 몰두하는 사람
    H = [(38,44),(39,33),(50,28),(61,33),(62,44),(63,53),(50,56),(37,53)]
    s.ring(H, 2, w=B); s.rub(H, p=.6, ang=1.4, soft=5)
    s.line([(41,56),(33,61),(28,72),(27,87)], w=B, p=.86); s.line([(59,56),(67,61),(72,72),(73,87)], w=B, p=.8)
    s.line([(8,89),(92,88.4)], w=2.2, p=.92, straight=True); s.line([(18,91),(17,110)], w=B, p=.8); s.line([(82,91),(83,110)], w=B, p=.86)
def note(s):                        # 친구가 건넨 쪽지
    s.line([(22,34),(23,98)], w=B, p=.86, straight=True); s.line([(22,33.4),(63,31.6)], w=B, straight=True, p=.9); s.line([(63,31.6),(78,46.6),(78.4,97)], w=B, straight=True, p=.8); s.line([(22.6,99),(79,98)], w=2, straight=True, p=.92)
    s.rub([(63.6,33),(77,46.6),(63.8,46.4)], p=.66, ang=.7, soft=4, smooth=False)
    s.line([(32,57),(41,55.6),(50,57.4),(60,55.8),(67,57)], w=1.5, p=.86); s.line([(32,69),(43,67.4),(54,69.4),(68,67.8)], w=1.5, p=.78); s.line([(32,81),(40,79.4),(49,81)], w=1.5, p=.86)

ALL = [note, chair, owl, cup, bowl, rabbit, bear, gull, snail, fox, flower, tangerine, back]
def run(i):
    s = Charcoal(i + 7); ALL[i](s); n = ALL[i].__name__
    im = Image.fromarray(np.dstack([np.full((H, W), c) for c in INK] + [s.a * 255]).round().astype('uint8'), 'RGBA')
    im.save(f'{OUT}/{n}.webp', quality=80, alpha_quality=80, method=4)
def paper():
    """이어 붙여도 티 나지 않는 종이 결 (색은 styles.css 의 --bg 와 같은 계열)"""
    r = np.random.default_rng(3); n = lambda q: (lambda z: z / z.std())(G(r.standard_normal((480, 480)), q, mode='wrap'))
    f = n(1.1) * 1.9 + n(2.6) * 1.7 + n(.5) * 1.1
    Image.fromarray(np.clip(np.array([241, 230, 208]) + f[..., None] * np.array([1, 1.05, 1.25]), 0, 255).astype('uint8')).save(f'{OUT}/paper.webp', quality=82, method=6)
if __name__ == '__main__':
    pick = [i for i, f in enumerate(ALL) if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    if len(sys.argv) < 2: paper()
    with Pool(4) as p: p.map(run, pick)
