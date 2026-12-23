"""images/ 의 마커 그림을 그립니다. 좌표는 가로 100 x 세로 125.
준비: pip install numpy scipy pillow
실행: python tools/art.py          (전부)
      python tools/art.py sea tea  (고른 것만)
"""
import sys, os, numpy as np, math
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates
from multiprocessing import Pool
K=10.8; W,H=1080,1350
def rgb(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
class A:
    def __init__(s,seed): s.r=np.random.default_rng(seed); s.c=np.zeros((H,W,3)); s.a=np.zeros((H,W))
    def curve(s,P,closed=True,n=14):
        P=np.array(P,float); N=len(P); out=[]
        for i in range(N if closed else N-1):
            g=lambda k:P[k%N] if closed else P[min(max(k,0),N-1)]
            a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
            for t in np.linspace(0,1,n,endpoint=False): out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        if not closed: out.append(P[-1])
        return np.array(out)
    def paint(s,m,col,ang=.2,tex=1,op=1,rnd=5):
        """m: 0..1 마스크 -> 둥근 모서리, 마른 붓 가장자리, 결"""
        ys,xs=np.where(m>.01); 
        if not len(ys): return
        y0,y1,x0,x1=max(ys.min()-30,0),min(ys.max()+30,H),max(xs.min()-30,0),min(xs.max()+30,W); m=m[y0:y1,x0:x1]; h,w=m.shape; r=s.r
        n=lambda sg:(lambda q:q/(q.std()+1e-9))(G(r.standard_normal((h,w)),sg))
        m=map_coordinates(m,[np.mgrid[0:h,0:w][0]+n(42)*4.6*min(1,min(h,w)/260),np.mgrid[0:h,0:w][1]+n(42)*4.6*min(1,min(h,w)/260)],order=1)
        f=G(m,rnd); f=f/max(min(1,np.percentile(f[m>.5],80) if (m>.5).any() else 1),.35)*1.0+n(14)*.035+n(2.2)*.045+n(.9)*.02
        al=np.clip((f-.5)*7+.5,0,1)
        yy,xx=np.mgrid[0:h,0:w]; ca,sa=math.cos(ang),math.sin(ang); bend=n(60)*7
        u=xx*ca+yy*sa; v=-xx*sa+yy*ca+bend
        base=r.standard_normal((300,300))
        def st(L,S): q=map_coordinates(base,[v/S%299,u/L%299],order=1,mode='wrap'); return (q-q.mean())/q.std()
        k=st(150,9)*.45+st(80,3.2)*.38+st(30,1.6)*.17; blot=n(34)
        rim=np.clip(1-G(m,11),0,.5)*2
        d=(k*.036+blot*.03+rim*-.05)*tex
        c=rgb(col)[None,None]; C=np.clip(c+np.where(d[...,None]>0,(255-c)*d[...,None]*1.25,c*d[...,None]*1.5),0,255)
        al*=op*(1-np.clip((k-1.15)*.32,0,.32)*tex)
        A0=s.a[y0:y1,x0:x1]; C0=s.c[y0:y1,x0:x1]; o=al+A0*(1-al)
        s.c[y0:y1,x0:x1]=(C*al[...,None]+C0*(A0*(1-al))[...,None])/np.maximum(o,1e-6)[...,None]; s.a[y0:y1,x0:x1]=o
    def poly(s,P,col,**k):
        im=Image.new('L',(W,H)); ImageDraw.Draw(im).polygon([tuple(p*K) for p in np.array(P,float)],fill=255); s.paint(np.asarray(im)/255,col,**k)
    def shape(s,P,col,**k): s.poly(s.curve(P),col,**k)
    def blob(s,x,y,rx,ry,col,w=.03,rot=0,**k):
        n=11; P=[]
        for i in range(n):
            t=2*math.pi*i/n; q=1+s.r.normal(0,w); X,Y=rx*q*math.cos(t),ry*q*math.sin(t); P.append((x+X*math.cos(rot)-Y*math.sin(rot),y+X*math.sin(rot)+Y*math.cos(rot)))
        s.shape(P,col,**k)
    def line(s,P,wd,col,smooth=True,closed=False,**k):
        Q=s.curve(P,closed) if smooth else np.array(P,float)
        if closed: Q=np.vstack([Q,Q[:1]])
        D=[Q[0]]
        for a,b in zip(Q[:-1],Q[1:]):
            m=max(1,int(np.hypot(*(b-a))*3)); D+= [a+(b-a)*i/m for i in range(1,m+1)]
        im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); L=len(D)
        jit=np.clip(G(s.r.standard_normal(L+40),9)[20:20+L]*5.6*.07,-.2,.2)
        for p,j in zip(D,jit): q=wd*K/2*(1+j); x,y=p*K; d.ellipse((x-q,y-q,x+q,y+q),fill=255)
        s.paint(np.asarray(im)/255,col,rnd=k.pop('rnd',2.2),**k)
    def dot(s,x,y,r,col): s.blob(x,y,r,r,col,tex=.3,rnd=1.4,w=.05)
    def flower(s,x,y,r,col,mid='#7a3b22',stem='#3f8f5b',h=13):
        s.line([(x,y),(x+.5,y+h)],1.5,stem); s.shape([(x+.5,y+h),(x-6,y+h-6.5),(x-6.5,y+h-1.5),(x-2,y+h+2)],stem,ang=.8,rnd=3); s.shape([(x+.5,y+h),(x+6.5,y+h-6),(x+7,y+h-1),(x+3,y+h+2)],stem,ang=-.8,rnd=3)
        for i in range(5): t=i*1.257+.3; s.blob(x+math.cos(t)*r*.62,y+math.sin(t)*r*.62,r*.55,r*.52,col,ang=t)
        s.blob(x,y,r*.6,r*.6,col); s.dot(x,y,r*.27,mid)
    def save(s,n): 
        im=Image.fromarray(np.dstack([s.c,s.a*255]).round().astype('uint8'),'RGBA')
        if n=='garden': im=im.crop((60,600,1080,1120))
        im.save(os.path.join(os.path.dirname(__file__),'..','images',n+'.webp'),quality=88,method=6)

GR,LG,BL,NV,PK,RD,OR,YE,BR,DK,CR,SK='#5f9f70','#a9cf8d','#92b4f0','#46587f','#f3b5b8','#b94c3b','#eda063','#f2cd78','#ab7650','#4b3630','#ecdcc6','#c3dbf3'
def ridge(s):
    s.shape([(28,84),(36,58),(52,43),(70,54),(80,84),(54,87)],'#9fcf9f',ang=-.5)
    s.shape([(4,88),(10,67),(26,54),(43,66),(51,88),(27,91)],GR,ang=.5)
    s.shape([(46,92),(54,77),(70,69),(87,78),(96,92),(70,95)],LG,ang=-.3)
    s.line([(27,56),(26.5,44)],2.2,BR); s.blob(26.5,37,10,8.5,'#e9b44c',rot=-.2,ang=.4)
    # 언덕 위의 개
    s.shape([(63,64),(64,60),(76,59.5),(79,61),(79,65),(64,66)],DK,rnd=4); s.blob(80.5,59,3.6,3,DK); s.line([(83,60),(85,60.6)],2.4,DK)
    for x in(65,68,75,78): s.line([(x,65),(x-.2,71)],1.9,DK)
    s.line([(64,61),(60.5,56.5)],1.6,DK); s.line([(79.2,57),(78.2,60)],2,'#2c1d19'); s.dot(82,58.4,.45,CR)
    s.blob(78,26,8,7.6,OR)
    for x,y in((14,101),(36,99),(60,103),(84,101)): s.line([(x-2,y-2.5),(x-.6,y+1),(x,y-3.4),(x+.6,y+1),(x+2.2,y-2.2)],.9,GR,smooth=False)
def vinyl(s):
    s.blob(47,70,34,33.5,NV,w=.012,ang=.6)
    for r in(29,24,19): s.line([(47+r*math.cos(t),70+r*math.sin(t)) for t in np.linspace(-2.6,-.9,7)],.6,'#8295cb'); s.line([(47+r*math.cos(t),70+r*math.sin(t)) for t in np.linspace(.5,2.1,7)],.6,'#8295cb')
    s.blob(47,70,11.5,11.5,PK,w=.02); s.dot(47,70,1.6,NV)
    s.shape([(78,15),(70,18),(67,27),(72,36),(82,38),(88,34),(80,32),(76,26),(77,19)],YE,ang=1,rnd=3)
    for x,y,q in((22,24,3),(48,20,2.1),(92,56,2.4),(9,43,1.9)):
        s.line([(x-q,y),(x+q,y)],1.1,YE); s.line([(x,y-q),(x,y+q)],1.1,YE)
    s.line([(90,70),(88,84),(80,96),(66,101)],2.4,BR); s.blob(90.5,66,4,4,DK); s.shape([(67,96.5),(60,95),(57.5,99.5),(64,104.5)],DK,rnd=3)
def fruit(s):
    s.blob(50,88,43,10.5,SK,w=.012,ang=.05); s.line([(50+36*math.cos(t),87+7*math.sin(t)) for t in np.linspace(.3,2.8,9)],.8,'#8db4e4')
    def leaf(x,y,c=GR):
        for t in(-2.7,-1.9,-1.1,-.4): s.shape([(x,y),(x+5*math.cos(t-.3),y+2.6*math.sin(t-.3)-.4),(x+7.5*math.cos(t),y+3.6*math.sin(t)),(x+5*math.cos(t+.3),y+2.6*math.sin(t+.3)+.6)],c,rnd=2.4,ang=t)
        s.line([(x,y),(x+.6,y-4.5)],1.4,BR)
    s.blob(31,71,16,13.5,OR,ang=.9); leaf(31,59.5)
    s.blob(66,72,15,13,'#e88f50',ang=-.7); leaf(66,61)
    s.shape([(49,73),(40,71),(36,80),(41,90),(50,91),(59,90),(63,80),(58,71)],RD,ang=1.3); s.line([(49.5,74),(51,66)],1.4,DK); s.shape([(51,68),(57,62),(62,63),(57,68)],LG,rnd=2.5)
    s.blob(76,33,9,8.2,YE); s.shape([(76,26),(82,19),(89,20),(84,26)],GR,rnd=2.5); 
    for x,y in((72,33),(76,37),(80,32)): s.dot(x,y,.5,OR)
    s.line([(16,30),(22,34),(28,30),(34,34),(40,30)],1.3,PK)
def stairs(s):
    cs=[PK,'#f0b26a','#9fc4f2',LG,'#e39280']
    for i in range(5): x=8+i*15.5; t=93-i*12; s.poly([(x,t),(x+16.2,t-.4),(x+16,107),(x+.2,107)],cs[i],ang=1.45,rnd=6)
    s.poly([(73,30),(86,29.6),(86.4,45.5),(72.6,45.6)],CR,rnd=4); s.poly([(69.5,31.5),(79.5,19),(90,31)],RD,rnd=5,ang=.6); s.poly([(77.6,36.5),(82,36.4),(82,45.4),(77.7,45.4)],BR,rnd=3); 
    # 계단을 오르는 달팽이
    s.line([(26,78.6),(35.5,78.8),(38,75),(38.2,72.5)],3,'#d9b48c'); s.line([(38,73),(37,69)],.7,BR); s.line([(38.6,73),(40.6,69.4)],.7,BR); s.blob(30,73.5,6,5.6,BR); s.line([(30+(.8+.62*t)*math.cos(t*1.25),73.5+(.8+.55*t)*math.sin(t*1.25)) for t in np.linspace(0,6.3,18)],.7,CR)
    s.blob(20,30,8.5,8.2,YE)
    for t in np.linspace(0,6.28,9)[:-1]: s.line([(20+12*math.cos(t),30+12*math.sin(t)),(20+15*math.cos(t),30+15*math.sin(t))],1.2,YE)
def dinner(s):
    for i in range(9): s.blob(30+i*4.2,58-3.5*math.sin((i+.6)/9.2*3.14)*2.1,5.6,5,'#fffdf6',tex=.35)
    s.poly(s.curve([(22,57),(48,55),(74,57),(76,61),(70,58.5)],False).tolist()+[(76,60),(22,60)],'#fffdf6',tex=.35)
    s.shape([(17,60),(33,60.5),(48,60),(64,60.5),(80,60),(77,76),(64,88),(48,90),(32,88),(20,76)],BL,ang=.15); s.poly([(37,87),(60,87),(61,94),(36,94)],'#6b95e2',rnd=4)
    for x,y in((27,69),(38,74),(49,70),(60,74),(70,69)): s.dot(x,y,1.5,'#f4f6ff')
    for x in(36,48,60): s.line([(x,40),(x+2.5,35),(x-2,30),(x+.8,24)],1.4,'#e3c9ab')
    s.line([(12,106),(82,102.5)],1.7,BR); s.line([(12,110.5),(82,106.5)],1.7,BR); s.blob(87,96,0.1,0.1,BR)
    s.shape([(78,33),(84,25),(94,29),(95,39),(87,45),(79,42)],'#fffaf0',tex=.6); s.line([(78,33),(84,25),(94,29),(95,39),(87,45),(79,42)],.7,'#e6cfa8',closed=True); s.blob(86.5,35,4,3.8,YE)
    s.shape([(12,30),(17,26),(22,30),(21,37),(17,42),(13,37)],RD,ang=1.2,rnd=3); s.line([(17,28),(17,23)],1.2,GR); s.line([(17,27),(12.5,24.5)],1.7,GR); s.line([(17,27),(21.5,24.5)],1.7,GR)
def speaker(s):
    s.poly([(28,30),(74,29),(75,99),(27,100)],'#c08a60',ang=1.5,rnd=9); s.blob(51,78,17,16.6,DK,w=.015); s.blob(51,78,10,9.6,'#7a5848',w=.02); s.blob(51,78,4,3.8,DK); s.blob(51,46,9,8.8,DK,w=.02); s.dot(51,46,3.2,PK)
    s.line([(33,100),(32,105)],3,DK); s.line([(69,100),(70,105)],3,DK)
    for k,x in enumerate((82,88,94)): s.line([(x,60-k*6),(x+3+k*.4,68),(x+3+k*.4,76),(x,84+k*6)],1.9,[OR,PK,RD][k])
    def note(x,y,c): s.blob(x,y,3.2,2.5,c,rot=-.3); s.line([(x+2.6,y-.5),(x+2.8,y-12)],1.2,c); s.line([(x+2.8,y-12),(x+6.4,y-9),(x+6,y-6)],1.5,c)
    note(13,52,NV); note(17,30,GR); note(9,78,OR)
    # 스피커 위 새
    s.shape([(39,24),(42,17),(48,16),(53,21),(60,20.5),(55,27),(45,29.5),(40,28)],BL,ang=.2,rnd=4); s.line([(40,20.5),(36.4,21.6)],1.8,OR); s.dot(43.4,20,.6,DK); s.line([(47,28),(47,31)],.8,DK); s.line([(50,28),(50,31)],.8,DK)
def sea(s):
    s.shape([(5,80),(20,69),(45,67),(72,68),(93,75),(97,91),(84,107),(55,112),(24,109),(7,98)],BL,ang=.05)
    for x,y,n in((14,84,3),(34,98,4),(14,96,2),(66,101,3)): s.line([(x+i*3.5,y+(1.4 if i%2 else 0)) for i in range(n*2+1)],1,'#dbe8ff')
    s.shape([(56,79),(66,73),(84,74),(91,80),(84,87),(63,87)],'#c9b79c',ang=.1)
    s.poly([(67.5,37),(79.5,37),(83,79),(64,79)],'#fffaf0',tex=.5,ang=1.5)
    s.poly([(66.9,45),(80.1,45),(81,54),(66,54)],RD,rnd=3); s.poly([(65.2,62),(81.7,62),(82.6,71),(64.4,71)],RD,rnd=3); s.poly([(69.5,28),(77.5,28),(77.7,37),(69.3,37)],YE,rnd=3); s.poly([(65.5,28.6),(73.5,18.5),(81.5,28.6)],RD,rnd=4)
    s.line([(60,31),(46,27)],1.5,YE); s.line([(60,35),(45,38)],1.5,YE)
    # 갈매기
    s.shape([(15,43),(22,40),(30,41),(38,37),(35,44),(27,48),(18,47)],'#fffdf6',tex=.4,rnd=4); s.line([(15,43),(22,40),(30,41),(38,37),(35,44),(27,48),(18,47)],.6,'#c9b79c',closed=True); s.shape([(24,43),(25,33),(32,27),(31,38),(29,44)],'#aeb9c6',rnd=3,ang=1.2); s.line([(15.4,44),(11.5,45)],1.7,OR); s.dot(18.6,43,.6,DK)
    s.shape([(27,77),(41,77),(38,83),(30,83)],BR,rnd=3); s.line([(34,77),(34,65)],1,DK); s.poly([(35.2,65),(42,75),(35.2,75)],PK,rnd=2.5)
def tea(s):
    s.line([(18,62),(8,61),(6,71),(11,79),(20,79)],3.4,GR); s.shape([(66,74),(76,69),(81,58),(87,57),(84,68),(77,79),(66,84)],GR,ang=-.9,rnd=4)
    s.shape([(18,70),(26,57),(43,53),(60,57),(69,70),(65,86),(52,93),(34,93),(21,86)],GR,ang=.25); s.shape([(28,57),(35,50.5),(43,49),(52,50.5),(59,57),(43,60)],'#7fb98a',rnd=4); s.blob(43.5,46,3.4,3.2,OR)
    for x,y in((31,74),(43,78),(55,74)): 
        for t in np.linspace(0,6.28,6)[:-1]: s.dot(x+2.1*math.cos(t),y+2.1*math.sin(t),1.25,CR)
        s.dot(x,y,1,OR)
    s.line([(93,92),(98,93),(97.5,99),(92,101)],1.9,PK); s.shape([(68,89),(81,89.5),(94,89),(92,101),(86,107),(76,107),(70,101)],PK,ang=.2); s.shape([(71,90.3),(81,89),(91,90.3),(81,92.5)],'#b5713d',rnd=2)
    for x in(76,85): s.line([(x,83),(x+2,79),(x-1.6,75),(x+.6,70.5)],1.2,'#e3c9ab')
    for x,y in((20,28),(36,20),(56,29),(74,21),(88,37),(10,44)): s.line([(x,y),(x-.5,y+3.4)],1.8,BL)
def books(s):
    y=106
    for x0,x1,h,c,t in((12,84,13,GR,0),(18,90,10,OR,.4),(14,78,14,BL,-.3),(24,84,9,PK,.3),(21,73,12,YE,0)):
        s.poly([(x0,y-h),(x1,y-h+t),(x1+.3,y-.6),(x0-.2,y-.4)],c,rnd=6,ang=.03); s.line([(x0+6,y-h+1.6),(x0+6,y-2)],1.1,'#fff6e2'); s.line([(x1-20,y-h/2),(x1-7,y-h/2+t)],1.2,'#fff6e2'); y-=h+.3
    # 책 위에서 자는 여우
    T=y; s.shape([(26,T-1),(27,T-10),(37,T-15.5),(51,T-15),(61,T-9),(62,T-1),(44,T)],'#c97448',ang=.2); s.shape([(56,T-5),(66,T-9),(75,T-6),(77,T-1),(66,T),(54,T)],'#c97448',rnd=4); s.shape([(71,T-6.5),(77,T-5),(79.5,T-1.4),(74,T-.3)],'#fff6e2',rnd=3)
    s.shape([(20,T-1),(18.5,T-8),(26,T-12),(35,T-8),(36,T-1),(27,T)],'#ba6339',rnd=4); s.poly([(20,T-9),(20,T-16),(26,T-11.5)],'#ba6339',rnd=3); s.poly([(28,T-11.5),(34,T-15.6),(34.5,T-8)],'#ba6339',rnd=3)
    s.line([(22,T-5.4),(23.4,T-4.4),(25,T-5.4)],.7,DK); s.line([(29.4,T-5.4),(31,T-4.4),(32.6,T-5.4)],.7,DK); s.dot(27,T-2.4,.9,DK)
    for x,yy,q in((78,30,3.2),(86,20,4.4)): s.line([(x-q,yy-q),(x+q,yy-q),(x-q,yy+q),(x+q,yy+q)],1.1,NV,smooth=False)
def garden(s):
    s.flower(18,76,8,PK,h=20); s.flower(42,70,9,YE,h=26); s.flower(66,77,8,RD,YE,h=19); s.flower(88,72,8,'#fff6e2',OR,h=24)

ALL=[ridge,vinyl,fruit,stairs,dinner,speaker,sea,tea,books,garden]
def run(i): s=A(i+40); ALL[i](s); s.save(ALL[i].__name__)
if __name__=='__main__':
    pick=[i for i,f in enumerate(ALL) if len(sys.argv)<2 or f.__name__ in sys.argv[1:]]
    with Pool(4) as p:p.map(run,pick)
