# Penceredeki üç boyutlu çerçeveleri çizer. Çalıştırma: python veri/cerceve3b.py onizleme.png
import numpy as np, json, sys
from PIL import Image, ImageDraw, ImageFilter
SP=sys.argv[1]; S=6; W,H=94,98; w,h,d,kn,ck=89,82,17,8.,5.5
src=Image.open('veri/kare.webp').convert('RGBA'); sw,sh=src.size
def dilim(): # kenarı kalınlaştırılmış ön yüz
    tw,th,b=w*S,h*S,int(kn*S); bs=(int(sw*.067)+1,int(sh*.085)+1); o=Image.new('RGBA',(tw,th))
    X=[0,bs[0],sw-bs[0],sw];Y=[0,bs[1],sh-bs[1],sh];A=[0,b,tw-b,tw];B=[0,b,th-b,th]
    for i in range(3):
        for j in range(3):
            if i==j==1: continue
            p=src.crop((X[i],Y[j],X[i+1],Y[j+1])).resize((A[i+1]-A[i],B[j+1]-B[j]),Image.LANCZOS); o.paste(p,(A[i],B[j]))
    a=np.asarray(o).astype(float).copy(); yy,xx=np.mgrid[0:th,0:tw]
    L,R,T,D=xx,tw-1-xx,yy,th-1-yy; m=np.minimum.reduce([L,R,T,D]); u=np.clip(m/b,0,1)
    dis=np.select([m==T,m==L,m==R],[1.32,1.12,.80],.68); ic=np.select([m==T,m==L,m==R],[.72,.84,1.12],1.25) # pahlı profil: dış yamaç ışık, iç yamaç gölge
    k=np.where(u<.5,dis+(1.12-dis)*(u/.5),1.12+(ic-1.12)*((u-.5)/.5)); k=np.where(u>.8,np.clip(k,.9,1.4)*1.1,k)
    a[...,:3]=np.clip(a[...,:3]*k[...,None]+18*np.exp(-((u-.42)/.13)**2)[...,None],0,255)
    a[...,3]=np.where(m>=b,0,a[...,3]); return Image.fromarray(a.astype('uint8'))
F=dilim()
def doygun(t):
    a=np.asarray(t.convert('RGBA')).astype(float).copy(); g=a[...,:3].mean(2,keepdims=True); a[...,:3]=(g+(a[...,:3]-g)*.84)*.94; return Image.fromarray(a.clip(0,255).astype('uint8'))
F=doygun(F)
def kenar(sol,sag): # kalınlığın rengi: üst ışıkta, yanlar gölgede; köşede yumuşak geçer
    a=np.asarray(F).astype(float).copy(); th,tw=a.shape[:2]; yy,xx=np.mgrid[0:th,0:tw]; R=int(9*S)
    vx=np.where(xx<R,xx-R,np.where(xx>tw-R,xx-tw+R,0));vy=np.where(yy<R,yy-R,0); n=np.hypot(vx,vy)+1e-6; ust=np.clip(-vy/n,0,1)**1.5; yan=np.where(xx<tw/2,sol,sag)
    t=np.array([150,84,44]); al=a[...,3].copy(); al[R//2:th-R//2,R//2:tw-R//2]=np.maximum(al[R//2:th-R//2,R//2:tw-R//2],0)
    a[...,:3]=np.clip(t*(ust*1.35+(1-ust)*yan)[...,None],0,255); return Image.fromarray(a.astype('uint8'))
ahsap=doygun(src.crop((60,3,360,17)))
def yap(ad,yaw):
    y=np.radians(yaw);e=np.radians(17);le=np.radians(3)
    def pr(p):
        X,Y,Z=p; Y,Z=Y*np.cos(le)+Z*np.sin(le)*0,Z-Y*np.sin(le) # Z: izleyiciye doğru
        X,Z=X*np.cos(y)+Z*np.sin(y),-X*np.sin(y)+Z*np.cos(y)
        Y,Z=Y*np.cos(e)-Z*np.sin(e),Y*np.sin(e)+Z*np.cos(e); k=620/(620-Z)
        return np.array([X*k,-Y*k])
    q=lambda *P:[pr(p) for p in P]; x0,x1=-w/2,w/2; i0,i1,j0,j1=x0+kn,x1-kn,kn,h-kn
    on=q((x0,h,0),(x1,h,0),(x1,0,0),(x0,0,0)); ar=q((x0,h,-d),(x1,h,-d),(x1,0,-d),(x0,0,-d))
    al=np.array(on+ar); ox=W/2-(al[:,0].min()+al[:,0].max())/2; oy=H-8-al[:,1].max(); P=lambda v:(v+[ox,oy])*S
    im=Image.new('RGBA',(W*S,H*S))
    def yuz(t,Q,kat):
        global_=im; tw,th=t.size; a=np.asarray(t.convert('RGBA')).astype(float).copy(); a[...,:3]=np.clip(a[...,:3]*kat,0,255); t=Image.fromarray(a.astype('uint8'))
        A=[];B=[]
        for (X,Y),(U,V) in zip([P(v) for v in Q],[(0,0),(tw,0),(tw,th),(0,th)]): A+=[[X,Y,1,0,0,0,-U*X,-U*Y],[0,0,0,X,Y,1,-V*X,-V*Y]];B+=[U,V]
        im.alpha_composite(t.transform(im.size,Image.PERSPECTIVE,np.linalg.solve(np.array(A),np.array(B)),Image.BICUBIC))
    def pol(Q,c,bl): 
        g=Image.new('L',im.size); ImageDraw.Draw(g).polygon([tuple(P(v)) for v in Q],fill=c); return g.filter(ImageFilter.GaussianBlur(bl*S))
    def golge(m): im.alpha_composite(Image.merge('RGBA',[Image.new('L',im.size,v) for v in(24,11,3)]+[m]))
    golge(pol(q((x0+3,0,-d),(x1+3,0,-d),(x1+7,0,13),(x0+7,0,13)),150,2.4)); golge(pol(q((x0,0,-d),(x1,0,-d),(x1+1,0,3),(x0-1,0,3)),210,.8))
    K=kenar(.62,.40)
    for n in range(35): z=-d+d*n/35; yuz(K,q((x0,h,z),(x1,h,z),(x1,0,z),(x0,0,z)),.93+.14*np.sin(n*1.9)*.5+.002*n)
    icq=q((i0,j1,0),(i1,j1,0),(i1,j0,0),(i0,j0,0)); mas=Image.new('L',im.size); ImageDraw.Draw(mas).polygon([tuple(P(v)) for v in icq],fill=255)
    im.paste((0,0,0,0),(0,0),mas)
    # çerçevenin kâğıda düşen gölgesi ve cam parıltısı
    gx=Image.new('L',im.size,150); ImageDraw.Draw(gx).polygon([tuple(P(v)) for v in q((i0+4,j1-6,0),(i1+9,j1-6,0),(i1+9,j0-9,0),(i0+4,j0-9,0))],fill=0); gx=gx.filter(ImageFilter.GaussianBlur(2*S))
    pr2=pol(q((i0+8,j1+4,0),(i0+30,j1+4,0),(i0-2,j0+12,0),(i0-24,j0+12,0)),74,.3); pr3=pol(q((i0+35,j1+4,0),(i0+41,j1+4,0),(i0+9,j0+12,0),(i0+3,j0+12,0)),58,.3)
    Z=Image.new('L',im.size)
    for m,c in((gx,(38,20,6)),(pr2,(255,255,255)),(pr3,(255,255,255))): im.alpha_composite(Image.merge('RGBA',[Image.new('L',im.size,v) for v in c]+[Image.composite(m,Z,mas)]))
    dik=ahsap.rotate(90,expand=True)
    yuz(ahsap,q((i0,j0,-ck),(i1,j0,-ck),(i1,j0,0),(i0,j0,0)),1.35)
    if yaw>0: yuz(dik,q((i1,j1,0),(i1,j1,-ck),(i1,j0,-ck),(i1,j0,0)),.95)
    if yaw<0: yuz(dik,q((i0,j1,-ck),(i0,j1,0),(i0,j0,0),(i0,j0,-ck)),.5)
    yuz(F,on,1)
    im.resize((W*4,H*4),Image.LANCZOS).save(f'site/gorsel/pencere/kare-{ad}.webp',quality=88,method=6)
    c=(pr((0,h/2,0))+[ox,oy]); a=(pr((10,h/2,0))-pr((-10,h/2,0)))/20; b=-(pr((0,h/2+10,0))-pr((0,h/2-10,0)))/20
    print(ad,'merkez%',round(c[0]/W*100,1),round(c[1]/H*100,1),'matrix',*[round(float(v),3) for v in(*a,*b)],'kagit',[[round(float(v),1) for v in (P(p-0)/S/[W,H]*100)] for p in icq]); return im
os=[yap('sol',19),yap('orta',0),yap('sag',-19)]
t=Image.open('site/gorsel/pencere/cerceve-istanbul.webp').convert('RGB'); T=Image.new('RGB',(3*W*S//1,H*S+40),'#a8693a')
for n,o in enumerate(os): 
    k=Image.new('RGBA',o.size,'#fdf0dc'); T.paste(o,(n*W*S,20),o)
T.save(SP)
