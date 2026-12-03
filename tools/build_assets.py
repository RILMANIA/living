"""
Membangun aset teks/gambar untuk beranda 3D LIVING.
Jalankan:  python3 tools/build_assets.py   (butuh opencv-python, numpy, pillow)
Hasil:
  assets/img/plate-clean.jpg  : gambar referensi tanpa teks/mandala/burung
  assets/img/bird-perched.png : potongan burung hinggap (RGBA)
  assets/img/maps.png         : R=kedalaman, G=bobot goyang daun, B=bobot ayunan kursi
  js/data/textures.js         : semua di atas sebagai data URI (agar jalan dari file:// tanpa server)
"""
import cv2, numpy as np, base64, os
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=lambda *a: os.path.join(ROOT,*a)
im=cv2.imread(P('assets/img/reference-home.png')); H,W=im.shape[:2]
gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)

# ---------- 1. hapus teks + mandala ----------
boxes=[(752,40,1010,262),(630,250,1130,350),(585,352,1175,386),(700,396,1060,420),(600,420,1165,455),(700,460,1060,492)]
mask=np.zeros((H,W),np.uint8)
closing=cv2.morphologyEx(gray,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
th=closing-gray
med=cv2.medianBlur(im,31).astype(np.float32)
diff=np.abs(im.astype(np.float32)-med).sum(2)
for (x0,y0,x1,y1) in boxes:
    mask[y0:y1,x0:x1]|=(((th[y0:y1,x0:x1]>9)|(diff[y0:y1,x0:x1]>34)).astype(np.uint8)*255)
mask=cv2.dilate(mask,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
plate=cv2.inpaint(im,mask,5,cv2.INPAINT_TELEA)

# ---------- 2. burung ----------
poly=np.array([(1389,205),(1394,200),(1400,197),(1406,196),(1414,198),(1420,203),(1428,208),(1436,214),(1443,223),(1449,231),
 (1454,236),(1453,239),(1458,246),(1465,254),(1469,260),(1463,263),(1458,262),(1451,254),(1446,245),(1441,242),(1434,243),
 (1431,247),(1425,252),(1420,252),(1418,247),(1412,251),(1408,251),(1412,245),(1415,241),(1408,236),(1402,228),(1399,219),
 (1398,211),(1393,208)],np.int32)
bm=np.zeros((H,W),np.uint8); cv2.fillPoly(bm,[poly],255)
inp=cv2.dilate(bm,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
# sprite dari gambar asli (sebelum inpaint)
x0,y0,x1,y1=1384,190,1474,268
sp=im[y0:y1,x0:x1].copy(); al=cv2.GaussianBlur(bm[y0:y1,x0:x1],(0,0),0.8)
sp4=cv2.resize(sp,None,fx=4,fy=4,interpolation=cv2.INTER_LANCZOS4); al4=cv2.resize(al,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
rgba=np.dstack([sp4,al4]); cv2.imwrite(P('assets/img/bird-perched.png'),rgba)
plate=cv2.inpaint(plate,inp,4,cv2.INPAINT_TELEA)
# sambung ranting yang tertutup burung (garis cokelat meruncing, warna diambil dari ranting asli)
col=np.array(im[240:247,1466:1472].reshape(-1,3).min(0),np.float32)*0.75+np.array(im[240:247,1466:1472].reshape(-1,3).mean(0),np.float32)*0.25
lay=plate.copy().astype(np.float32); m2=np.zeros((H,W),np.float32)
for t in np.linspace(0,1,260):
    x=1406+54*t; y=252.5-9*t-2.2*np.sin(np.pi*t)*0.6; r=1.5+1.6*t
    cv2.circle(m2,(int(x*16),int(y*16)),int(r*16),1.0,-1,cv2.LINE_AA,4)
m2=cv2.GaussianBlur(m2,(0,0),0.7)[...,None]
plate=(plate*(1-m2)+col*m2).astype(np.uint8)
cv2.imwrite(P('assets/img/plate-clean.jpg'),plate,[cv2.IMWRITE_JPEG_QUALITY,90])

# ---------- 3. peta kedalaman / goyang / ayunan ----------
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32)
h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
green=((h>22)&(h<75)&(s>55)&(v>55)).astype(np.float32)
green=cv2.GaussianBlur(green,(0,0),2.2)
def sstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def poly_mask(pts,blur=14):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255)
    return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),blur)
def ell(cx,cy,rx,ry,rot=0,blur=14):
    m=np.zeros((H,W),np.uint8); cv2.ellipse(m,(int(cx),int(cy)),(int(rx),int(ry)),rot,0,360,255,-1)
    return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),blur)
# kedalaman dasar: langit/gunung jauh -> lantai dekat
horizon=520.
base=0.06+0.20*sstep(380,horizon,yy)+0.62*sstep(horizon,H,yy)**1.15
depth=base.copy()
chair=ell(282,520,172,262,0,10)
wall=poly_mask([(0,0),(214,0),(222,420),(232,830),(0,941)],10)
sofa=poly_mask([(1215,570),(1672,540),(1672,900),(1215,880)],12)
table=ell(1200,810,160,85,0,12)
rug=poly_mask([(715,830),(1672,800),(1672,941),(760,941)],12)
fount=poly_mask([(560,590),(850,600),(845,830),(580,830)],10)
beam=poly_mask([(210,0),(1672,0),(1672,62),(210,70)],6)
def lerp_to(d,m,val): return d*(1-m)+val*m
depth=lerp_to(depth,fount,0.58); depth=lerp_to(depth,sofa,0.72); depth=lerp_to(depth,table,0.74); depth=lerp_to(depth,rug,0.86)
depth=lerp_to(depth,chair,0.82); depth=lerp_to(depth,wall,0.92)
# daun/ sulur depan
top_fol=green*sstep(470,150,yy)           # di atas
depth=lerp_to(depth,np.clip(top_fol*1.3,0,1),0.95)
depth=lerp_to(depth,beam,0.93)
bl=green*((xx<430)&(yy>440)).astype(np.float32); depth=lerp_to(depth,cv2.GaussianBlur(bl,(0,0),6),1.0)
depth=cv2.GaussianBlur(depth,(0,0),3)

# bobot goyang daun
zone=np.zeros((H,W),np.float32)
top=(yy<430)
sm=lambda m: cv2.GaussianBlur(m,(0,0),18)
zone+= green*sm(top.astype(np.float32))*(0.30+0.70*sstep(0,360,yy))*1.0
# palem/pohon jauh (kecil)
far=((yy>=420)&(yy<590)).astype(np.float32)
zone+= green*sm(far)*0.28*(1-sm(top.astype(np.float32))*0.0)
# pakis di sekitar air mancur & tanaman kiri bawah & kanan bawah
fern=((xx>430)&(xx<930)&(yy>=520)&(yy<830)).astype(np.float32)
zone+= green*sm(fern)*0.75
left=((xx<420)&(yy>=430)).astype(np.float32); zone+= green*sm(left)*0.65
right=((xx>1380)&(yy>=560)).astype(np.float32); zone+= green*sm(right)*0.5
# sawah tidak ikut bergoyang
rice=((xx>=900)&(xx<1380)&(yy>=575)&(yy<740)).astype(np.float32)
zone=zone*(1-cv2.GaussianBlur(rice,(0,0),10))
# bunga hibiscus & daun (merah) kiri bawah ikut sedikit
red=(((h<8)|(h>170))&(s>120)&(v>90)&(xx<300)&(yy>650)).astype(np.float32)
zone+=cv2.GaussianBlur(red,(0,0),3)*0.55
zone=np.clip(cv2.GaussianBlur(zone,(0,0),1.5),0,1)

# bobot ayunan kursi (tali + tubuh kursi + selimut)
sw=np.zeros((H,W),np.float32)
rope=np.zeros((H,W),np.uint8); cv2.line(rope,(276,0),(280,285),255,16)
sw=np.maximum(cv2.GaussianBlur(rope.astype(np.float32)/255,(0,0),4), ell(282,520,176,258,0,7))
blanket=poly_mask([(255,640),(440,640),(445,830),(400,870),(300,860),(262,760)],8)
sw=np.maximum(sw,blanket)
sw=np.clip(sw*1.15,0,1)

maps=np.dstack([depth,zone,sw]); maps=(np.clip(maps,0,1)*255).astype(np.uint8)
maps=cv2.resize(maps,(W//2,H//2),interpolation=cv2.INTER_AREA)
Image.fromarray(maps).save(P('assets/img/maps.png'),optimize=True)

# ---------- 4. data URI ----------
def uri(path,mime): return 'data:%s;base64,%s'%(mime,base64.b64encode(open(path,'rb').read()).decode())
js='/* dibuat otomatis oleh tools/build_assets.py */\nwindow.LIVING_TEX={\n plate:"%s",\n maps:"%s",\n bird:"%s",\n size:[%d,%d]\n};\n'%(
  uri(P('assets/img/plate-clean.jpg'),'image/jpeg'),uri(P('assets/img/maps.png'),'image/png'),uri(P('assets/img/bird-perched.png'),'image/png'),W,H)
open(P('js/data/textures.js'),'w').write(js)
print('selesai', os.path.getsize(P('js/data/textures.js'))//1024,'KB')
