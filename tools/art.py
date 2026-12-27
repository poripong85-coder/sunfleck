"""images/ 의 목탄 그림과 종이 결을 그립니다. 좌표는 가로 100 x 세로 125.
준비: pip install numpy scipy pillow
실행: python tools/art.py          (전부)
      python tools/art.py sea tea  (고른 것만)
"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G
from multiprocessing import Pool
K, W, H = 10.8, 1080, 1350
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'images')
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

def ridge(s):
    s.line([(47,80),(56,62),(70,54),(84,61),(97,82)]); 
    A = [(3,86),(12,66),(29,52),(46,62),(57,86)]; s.wipe(A + [(30,92)]); s.line(A[:4], p=.85); s.line([(44.5,60.5),(52,72),(57,85)], p=.7)
    s.rub([(40,60),(48,67),(56,84),(42,85),(44,72)], p=.44, ang=1.1, soft=16)
    s.line([(4,90),(50,89),(97,90.5)], w=1.25, p=.85, straight=True)
    s.line([(29,52),(28.5,41)], w=1.2); s.rub(s.oval(28.5,34,8.5,7.6), p=.6, ang=-.5, soft=8)
    # 능선 위의 개
    s.line([(65,48.5),(75,47.6)], p=.85); s.lines([(65.2,48.8),(64.6,55.5)], [(67.6,49.6),(67.4,54.6)], [(74,49.4),(74.4,54.6)], [(76.4,48.5),(77,55.6)], w=.95)
    s.line([(65,48.5),(61.6,43.4)], w=.9); s.line([(75,47.6),(76.2,42),(81,41),(85.6,43.6),(84.6,46.6),(79.4,47.4)], w=.9); s.rub(s.oval(77,44.4,1.7,3.3), p=.85, soft=4); s.dot(85.6,43.6,.8); s.dot(81.2,43.3,.5)
def vinyl(s):
    # 새벽에 깨어 있는 토끼와 음반
    s.lines([(37,47),(32,27),(35,14),(41,18),(44,44)], [(53,44),(56,20),(62,13),(66,22),(60,47)], p=.8); s.rub([(37,40),(35,26),(37,18),(40,24),(41,40)], p=.42, ang=1.4, soft=9)
    s.line([(37,46),(31,56),(32,68)]); s.line([(44,43.6),(53,43.6)]); s.line([(60,46),(66,56),(65,68)])
    s.dot(40.5,56.5,1.5); s.dot(56.5,56.5,1.5); s.rub(s.oval(48.5,61.5,1.9,1.3), p=.9, soft=3); s.lines([(36,62),(25,60)], [(36,65),(26,66.5)], [(61,62),(73,59.6)], [(61,65),(72,66)], w=.7, p=.75)
    D = s.oval(48.5,90,25.5,25,w=.012); s.wipe(D); s.rub(D, p=.5, ang=.5, soft=7); s.ring(D, 3, w=1.2)
    L = s.oval(48.5,90,8.4,8.2); s.wipe(L); s.ring(L, 2); s.dot(48.5,90,1.1)
    for x in (27.5, 69.5): 
        q = s.oval(x,73.5,5,4,rot=-.5 if x<40 else .5); s.wipe(q); s.ring(q, 2, w=.95)
    s.line([(86,17),(80.5,21),(80.6,29),(87,33),(92,31)], w=1.1); s.line([(86,17),(85,24),(92,31)], w=1)
def fruit(s):
    def kaki(x, y, r, dark=0):
        P = [(x,y-r*.72),(x+r*.75,y-r*.72),(x+r,y),(x+r*.68,y+r*.68),(x,y+r*.76),(x-r*.7,y+r*.68),(x-r,y),(x-r*.75,y-r*.74)]; s.wipe(P)
        if dark: s.rub(P, p=.5, ang=-.6, soft=9)
        s.ring(P, 3)
        for X, Y in ((-8.5,1.6),(-3.6,5.4),(3.4,5.6),(8.6,1.4)): s.line([(x,y-r*.66),(x+X*.6,y-r*.66+Y*.45),(x+X,y-r*.66+Y)], w=2.5, p=.95)
        s.line([(x,y-r*.7),(x+.6,y-r*.7-6)], w=1.3, p=.9)
    kaki(27,81,19); kaki(66,83,17,1); s.line([(3,98),(48,97.4),(97,98.2)], w=1.25, p=.86, straight=True)
    # 구경 온 새
    s.line([(70,46.5),(63,45.5),(59,50.5),(60,57.5),(67,62),(77,59.5),(86,50.5)]); s.line([(70,46.5),(75,51.5),(86,50.5)]); s.rub([(68,52.5),(77,53.1),(84,51.3),(76,58.5),(69,58.1)], p=.5, soft=7); s.dot(64,50.7,.8); s.line([(59,51.1),(54.4,53.1),(59.4,54.3)], w=.85, straight=True); s.lines([(66.5,62.5),(65.8,69.5)], [(70.5,62.5),(70.6,69.5)], w=.8)
def stairs(s):
    x, y = 6, 101; 
    for i in range(6):
        s.line([(x, y), (x+.3, y-10.6)], straight=True, p=.78); s.line([(x-.4, y-11), (x+15.2, y-11.3)], straight=True, p=.88, w=1.2)
        if i % 2: s.rub([(x+.6,y-10),(x+5,y-10),(x+4.6,y-.8),(x+.6,y-.6)], p=.42, ang=1.45, soft=9, smooth=False)
        x += 15; y -= 11.2
    # 달팽이
    s.line([(34.6,66),(44.6,66),(48,63.4),(48.6,58.6)], w=1.1); s.lines([(48.2,58.6),(46.8,54)], [(49,58.6),(50.8,54.4)], w=.7); s.dot(46.7,53.4,.6); s.dot(51,53.8,.6)
    C = s.oval(40,60,5.4,5.3,w=.01); s.wipe(C); s.rub(C, p=.34, soft=6); s.ring(C, 2, w=.95); s.line([(40+.62*t*math.cos(t+.4), 60+.6*t*math.sin(t+.4)) for t in np.linspace(.5, 6.2, 18)], w=.75)
    s.ring(s.oval(20,29,7.6,7.4), 2)
def dinner(s):
    # 혼자 저녁을 먹는 곰
    s.line([(29,42),(26,34),(32,28),(39,33)]); s.line([(61,33),(68,28),(74,34),(71,42)]); s.rub(s.oval(32.6,34.4,3.4,3.2), p=.6, soft=5); s.rub(s.oval(67.4,34.4,3.4,3.2), p=.6, soft=5)
    s.line([(39,33),(50,30.6),(61,33)]); s.line([(29,42),(25.4,54),(30,66),(38,70.6)]); s.line([(71,42),(74.6,54),(70,66),(62,70.6)])
    s.dot(39.5,49,1.4); s.dot(60.5,49,1.4); s.rub(s.oval(50,58,9.4,6.6), p=.4, soft=12); s.rub(s.oval(50,55.4,2.9,1.9), p=.95, soft=3); s.line([(46.6,61),(50,62.4),(53.4,61)], w=.8)
    s.line([(30,68),(20,79),(16.5,92)]); s.line([(70,68),(80,79),(83.5,92)])
    B = [(34,77),(66,77),(63.6,87),(57,92.4),(43,92.4),(36.4,87)]; s.wipe(B); s.line([(33,77),(50,76.4),(67,77.2)], w=1.2, p=.88); s.lines([(34,78),(36.4,87),(43,92)], [(66,78),(63.6,87),(57,92)]); s.line([(38,76),(44,71.6),(50,70.6),(57,71.8),(62,76)], w=.95, p=.65)
    s.line([(4,94),(50,93.2),(96,94.4)], w=1.5, p=.92); s.line([(13,96),(14,117)]); s.line([(87,96.4),(85.6,117)]); s.lines([(72,90.4),(93,88)], [(72.4,92),(93.4,90.6)], w=.75)
    s.lines([(44,21),(46,17),(43,13),(45,8.6)], [(54,21),(56,17),(53,13),(55,8.6)], w=.9, p=.62)
def speaker(s):
    s.line([(25,38),(69,37.4)], straight=True, w=1.2, p=.88); s.line([(24.6,40),(25.6,106)], straight=True); s.line([(69.6,39),(69,106.4)], straight=True, p=.72); s.line([(24,107),(70.6,107.4)], straight=True, w=1.6, p=.92)
    C = s.oval(47,85,16,15.6,w=.015); s.rub(C, p=.48, ang=.4, soft=9); s.ring(C, 3); i = s.oval(47,85,5.4,5.2); s.wipe(i); s.rub(i, p=.9, soft=4); c = s.oval(47,54,8,7.8); s.ring(c, 2); s.dot(47,54,2.4)
    # 스피커 위의 새
    s.line([(42,19),(35,18.4),(31.4,24),(33,31),(41,35),(51,32),(59,22)]); s.line([(42,19),(47.6,24),(59,22)]); s.rub([(41,25.6),(49,25.6),(56,23.6),(49,31),(42,31)], p=.6, soft=7); s.dot(36.6,23.4,.85); s.lines([(31.4,24),(25.6,20.6)], [(31.6,26.6),(25.8,28)], [(25.6,20.6),(30.6,25.2),(25.8,28)], w=.8)
    s.lines([(77,75),(80.4,85),(77,95)], [(84,69),(88.6,85),(84,101)], [(91,63),(96.6,85),(91,107)], p=.75)
    for x, y in ((11,37),(13.6,59)): s.rub(s.oval(x,y,2.6,1.9,rot=-.3), p=.92, soft=3); s.line([(x+2.2,y-.4),(x+2.4,y-11),(x+6,y-8)], w=.8, straight=True)
def sea(s):
    s.line([(2,74),(33,73.6)], straight=True, p=.72); s.line([(52,73.6),(98,74.2)], straight=True, p=.78)
    s.lines([(35.4,44),(33,76)], [(48.6,44),(51.4,76)], straight=True); s.line([(33.8,43),(50.4,43)], straight=True, w=1.2); s.line([(34.6,31.6),(42,24),(49.6,31.6),(34.6,31.8)], straight=True); s.lines([(37,32),(37,42)], [(47,32),(47,42)], w=.9, straight=True); s.dot(42,37.4,1.7)
    s.rub([(35.6,49),(48.8,49),(49.6,57),(34.8,57)], p=.62, soft=5, smooth=False); s.rub([(34.4,65),(50.2,65),(51,74),(33.6,74)], p=.62, soft=5, smooth=False); s.line([(24,78),(33,75.6),(51,75.8),(61,78.6)], w=1.3)
    s.lines([(8,86),(13,84.4),(18,86),(23,84.4)], [(36,90),(41,88.4),(46,90),(51,88.4)], [(12,101),(17,99.4),(22,101),(27,99.4),(32,101)], p=.62, w=.9)
    # 갈매기
    G_ = [(74,75),(69,79),(69.6,87),(72,97),(82,102),(93,96),(99,87),(88,88),(80,84),(80,78)]; s.wipe(G_); s.line([(80,85),(80.4,78),(75,74.6),(69.6,78),(69.4,86),(72,97),(82,102),(92,97)]); s.line([(80,85),(88,89),(99,87)]); s.line([(92,97),(99,87)]); s.rub([(79,91),(88,91.6),(97,88.4),(89,97),(81,97)], p=.56, soft=8)
    s.dot(74,80.4,.95); s.rub([(69,82),(62,84.6),(69.4,85.4)], p=.8, soft=3); s.lines([(79,102.6),(78.4,112)], [(85,102),(85.4,112)], w=.85); s.line([(66,113.4),(96,113)], w=1.6, p=.9)
def tea(s):
    s.line([(23,66),(19,79),(24,92),(34,98)]); s.line([(36,98.6),(57,98.4)], w=1.25, p=.88); s.line([(58,98),(68,91),(71.4,79),(67,66)]); s.line([(23,65),(32,59),(45,57),(58,59),(67,65)], w=1.2)
    s.rub([(29,60),(35,52),(45,49),(55,52),(61,60),(45,57.6)], p=.62, soft=6); s.dot(45,45,2.6)
    s.line([(21,70),(10,67.4),(6.4,77),(11,87),(22,88)]); s.line([(70,74),(78,71),(82,60),(87.4,56.6)]); s.line([(71,86),(80,80),(86,68),(90.4,58.6)]); s.line([(86.6,56.2),(91,58.6)], w=.95)
    s.rub([(58,64),(66,68),(70,79),(66,90),(58,95),(62,80)], p=.4, ang=1.2, soft=15)
    s.dot(37,76,1.2); s.dot(52,76,1.2); s.line([(42,80),(44.6,81.6),(47,80)], w=.8)
    s.lines([(74,94.6),(76,103),(80,106)], [(96,94.6),(94,103),(90,106)]); s.line([(73,94),(97,94.2)], w=1.2, straight=True); s.line([(79,106.6),(91,106.6)], w=1.2, straight=True); s.lines([(82,89),(84,85),(81,81),(83,77)], [(89,89),(91,85),(88,81),(90,77)], w=.85, p=.6)
    s.line([(4,107.6),(70,107.2)], p=.7, straight=True)
def books(s):
    y = 109
    for a, b, h, d in ((12,86,14,0),(20,92,10,1),(14,80,13,0),(24,85,9,0)):
        s.line([(a,y-h),(b,y-h+.5)], straight=True, w=1.2, p=.86); s.line([(a-.3,y-h+1.5),(a+.4,y-1.5)], straight=True); s.line([(b+.3,y-h+1.5),(b-.3,y-1.5)], straight=True, p=.7)
        if d: s.rub([(a+.6,y-h+1),(b-.6,y-h+1),(b-.6,y-1),(a+.6,y-1)], p=.54, ang=.03, soft=6, smooth=False)
        else: s.line([(a+7,y-h+2),(a+7,y-2)], w=.8, p=.6, straight=True)
        y -= h
    s.line([(11,109.4),(88,109.6)], w=1.5, p=.92, straight=True); T = y
    # 책 위에서 자는 여우
    s.line([(37,T-13),(48,T-20),(62,T-18),(72,T-9),(74,T-1.4)]); s.line([(23,T-10),(22,T-22),(29,T-16.4)], straight=True); s.line([(36,T-16.4),(43,T-22),(43,T-10)], straight=True); s.rub([(23,T-12),(22.6,T-20),(28,T-16)], p=.85, soft=3, smooth=False); s.rub([(37,T-16),(42.4,T-20.6),(42.6,T-12)], p=.85, soft=3, smooth=False)
    s.line([(29,T-16.4),(36,T-16.4)]); s.line([(23,T-10),(26,T-4),(33,T-1.6),(40,T-4),(43,T-10)]); s.lines([(26,T-9.6),(28,T-8.4),(30,T-9.6)], [(36,T-9.6),(38,T-8.4),(40,T-9.6)], w=.8); s.dot(33,T-4,1.2)
    s.line([(73,T-8),(82,T-9),(88,T-3.6),(82,T-1),(62,T-1.6),(50,T-3)]); s.rub([(80,T-8.4),(87,T-4),(81,T-1.4),(77,T-4.6)], p=.8, soft=4)
    s.rub([(52,T-17),(63,T-16),(71,T-7),(60,T-7)], p=.38, ang=.5, soft=14)
def garden(s):
    for x, y, h, d in ((17,82,22,0),(40,74,30,1),(64,84,20,0),(86,76,28,0)):
        s.line([(x,y+4),(x+.6,y+h)], w=1); s.line([(x+.4,y+h-3),(x-6,y+h-11)], w=.95); s.line([(x+.6,y+h-4),(x+6.4,y+h-13)], w=.95)
        for i in range(5):
            t = i * 1.257 + x; P = s.oval(x+math.cos(t)*5.2, y+math.sin(t)*5.2, 3.5, 3.2); 
            if d: s.rub(P, p=.5, soft=5)
            s.ring(P, 1, w=.95)
        s.dot(x, y, 1.9)
    s.line([(4,105),(97,104.6)], w=1.4, p=.9, straight=True)

ALL = [ridge, vinyl, fruit, stairs, dinner, speaker, sea, tea, books, garden]
def run(i):
    s = Charcoal(i + 7); ALL[i](s); n = ALL[i].__name__
    im = Image.fromarray(np.dstack([np.full((H, W), c) for c in INK] + [s.a * 255]).round().astype('uint8'), 'RGBA')
    if n == 'garden': im = im.crop((0, 680, 1080, 1180))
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
