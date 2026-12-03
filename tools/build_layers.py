"""Potong layer (kursi, tanaman) dari PNG berlatar putih menjadi RGBA, siapkan latar & peta goyang.
Jalankan: python3 tools/build_layers.py"""
import cv2, numpy as np, os
from scipy import ndimage as ndi
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=lambda *a: os.path.join(ROOT,*a)
W,H=1670,941

def load(n):
    im=cv2.imread(P('assets/img/src',n)); return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA) if im.shape[1]!=W else im

def cutout(im, protect_flowers=False):
    f=im.astype(np.float32); mn=f.min(2); mx=f.max(2)
    neutral=((mx-mn)<=7)&(mn>=236)
    bg=neutral.copy()
    if protect_flowers:
        # bunga melati: kelopak putih dengan pusat kuning-oranye -> komponen putih kecil di dekat pusat tetap utuh
        b,g,r=f[...,0],f[...,1],f[...,2]
        center=((r>200)&(g>140)&(b<125)&(r-b>110))
        near=cv2.dilate(center.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))>0
        lab,n=ndi.label(bg); 
        if n:
            sizes=ndi.sum(bg,lab,range(1,n+1)); touch=ndi.maximum(near,lab,range(1,n+1))
            for i in range(1,n+1):
                if sizes[i-1]<1800 and touch[i-1]: bg[lab==i]=False
    a=(~bg).astype(np.float32)
    a=cv2.GaussianBlur(a,(0,0),0.9)
    a=np.clip((a-0.25)/0.6,0,1)
    # buang bintik kecil sisa (noise latar)
    m=(a>0.5).astype(np.uint8); lab,n=ndi.label(m)
    if n:
        sizes=ndi.sum(m,lab,range(1,n+1)); small=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s<40]); a[small]=0
    # warna tepi: ambil dari piksel padat terdekat (hilangkan halo putih)
    solid=a>0.92
    idx=ndi.distance_transform_edt(~solid,return_distances=False,return_indices=True)
    col=im[idx[0],idx[1]]
    out=np.dstack([np.where((a>0.92)[...,None],im,col),(a*255).astype(np.uint8)])
    return out

chair=cutout(load('chair-raw.png'))
plants=cutout(load('plants-raw.png'),protect_flowers=True)
# buang bak batu/ledge (pakis dibiarkan menempel pada teras)
hsv=cv2.cvtColor(plants[...,:3],cv2.COLOR_BGR2HSV)
hh,ss,vv=hsv[...,0],hsv[...,1],hsv[...,2]
isg=((hh>22)&(hh<90)&(ss>70))|(((hh<10)|(hh>165))&(ss>110))
rect=np.zeros((H,W),bool); rect[755:830,190:1350]=True
ledge=rect&~isg
ledge=cv2.morphologyEx(ledge.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))>0
ledge=cv2.dilate(ledge.astype(np.uint8),np.ones((3,3),np.uint8))>0
plants[...,3]=np.where(ledge,0,plants[...,3])
# pakis kanan menutup meja teh -> dibuang (hanya pakis kiri-tengah yang dipakai)
_y,_x=np.mgrid[0:H,0:W].astype(np.float32)
cut=np.clip((_x-1000)/50,0,1)*(_y>=545)
plants[...,3]=(plants[...,3]*(1-cut)).astype(np.uint8)
m=(plants[...,3]>40).astype(np.uint8); lab,n=ndi.label(m)
if n:
    sizes=ndi.sum(m,lab,range(1,n+1)); small=np.isin(lab,[i+1 for i,z in enumerate(sizes) if z<60]); plants[...,3][small]=0
bg=load('bg-raw.png')
cv2.imwrite(P('assets/img/layer-chair.png'),chair)
cv2.imwrite(P('assets/img/layer-bg.jpg'),bg,[cv2.IMWRITE_JPEG_QUALITY,92])
# pratinjau di atas latar
for n,l in (('chair',chair),('plants',plants)):
    a=l[...,3:4].astype(np.float32)/255; comp=(l[...,:3]*a+bg*(1-a)).astype(np.uint8); cv2.imwrite(f'/tmp/prev_{n}.png',comp)

# ---------- peta kedalaman (R) & bobot goyang (G) ----------
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def gb(m,s): return cv2.GaussianBlur(m,(0,0),s)
def polym(pts,blur=12):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255); return gb(m.astype(np.float32)/255,blur)
def mix(d,m,v): return d*(1-m)+v*m
hsvb=cv2.cvtColor(bg,cv2.COLOR_BGR2HSV).astype(np.float32); hb,sb,vb=hsvb[...,0],hsvb[...,1],hsvb[...,2]
green=gb(((hb>20)&(hb<80)&(sb>60)&(vb>60)).astype(np.float32),2.0)
base=0.06+0.20*sstep(380,520,yy)+0.62*sstep(520,H,yy)**1.15
d=base
d=mix(d,polym([(0,0),(214,0),(222,420),(232,830),(0,941)],10),0.92)          # dinding kayu
d=mix(d,polym([(1215,570),(1670,540),(1670,900),(1215,880)],12),0.72)          # sofa
d=mix(d,polym([(1060,740),(1350,740),(1350,890),(1060,890)],12),0.74)          # meja
d=mix(d,polym([(715,830),(1670,800),(1670,941),(760,941)],12),0.86)            # karpet
d=mix(d,polym([(215,725),(1215,725),(1215,800),(215,800)],10),0.62)            # pagar batu
d=mix(d,np.clip(green*sstep(470,150,yy)*1.3,0,1),0.95)                          # daun atas
d=mix(d,polym([(210,0),(1670,0),(1670,62),(210,70)],6),0.93)                    # balok
bgd=gb(d,3)
top=(yy<470).astype(np.float32)
zone=green*gb(top,18)*(0.25+0.75*sstep(0,360,yy))
far=((yy>=420)&(yy<590)).astype(np.float32); zone+=green*gb(far,18)*0.22
rice=((xx>=380)&(xx<1380)&(yy>=575)&(yy<740)).astype(np.float32); zone*=1-gb(rice,10)
bgz=np.clip(gb(zone,1.5),0,1)
bgm=np.dstack([bgd,bgz,np.zeros_like(bgd)])
# tanaman: R=kedalaman, G=goyang
al=plants[...,3].astype(np.float32)/255
vine=sstep(540,500,yy)                                       # 1 di atas (sulur), 0 di bawah
w_v=(0.22+0.78*sstep(0,430,yy))*vine
w_f=np.clip((815-yy)/330,0,1)**0.9*0.85*(1-vine)
w_h=gb(((xx<430)&(yy>420)).astype(np.float32),25)*0.6*(1-vine)
pw=np.clip(np.maximum(np.maximum(w_v,w_f),w_h)*gb(al,3),0,1)
pd=mix(mix(np.full((H,W),0.74,np.float32),np.full((H,W),0.95,np.float32),vine),np.full((H,W),0.92,np.float32),gb(((xx<430)&(yy>420)).astype(np.float32),25))
plm=np.dstack([pd,pw,np.zeros_like(pd)])
def save(m,path):
    m=(np.clip(m,0,1)*255).astype(np.uint8); m=cv2.resize(m,(W//2,H//2),interpolation=cv2.INTER_AREA)
    cv2.imwrite(path,m[...,::-1])           # BGR->RGB agar R=kedalaman, G=goyang
save(bgm,P('assets/img/map-bg.png')); save(plm,P('assets/img/map-plants.png'))
cv2.imwrite(P('assets/img/layer-plants.png'),plants)
# ---------- data URI ----------
import base64
def uri(path,mime): return 'data:%s;base64,%s'%(mime,base64.b64encode(open(path,'rb').read()).decode())
js='/* dibuat otomatis oleh tools/build_layers.py */\nwindow.LIVING_TEX={\n'
for k,f,mm in [('bg','layer-bg.jpg','image/jpeg'),('bgMap','map-bg.png','image/png'),('plants','layer-plants.png','image/png'),('plantsMap','map-plants.png','image/png'),
               ('chair','layer-chair.png','image/png'),('fountain','layer-fountain.png','image/png'),('bird','bird-perched.png','image/png')]:
    js+=' %s:"%s",\n'%(k,uri(P('assets/img',f),mm))
js+=' fountainRect:[470,570,410,265],\n size:[%d,%d]\n};\n'%(W,H)
open(P('js/data/textures.js'),'w').write(js); print('textures.js',os.path.getsize(P('js/data/textures.js'))//1024,'KB')
