"""RC 36.17 — gera medalhas/*.webp: metal polido com gravação guilhoché, esmalte colorido e símbolo em relevo.
Cada conquista tem o seu desenho: a forma vem da modalidade, o metal do nível, o símbolo e o número da própria conquista.
Uso: python3 fonte/arte/medalhas.py [id ...]     (precisa de playwright, numpy, opencv e scipy; só roda na bancada, nunca no app)"""
import sys,os,json,math,base64,re,numpy as np,cv2
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
from playwright.sync_api import sync_playwright
AQ=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.dirname(os.path.dirname(AQ));DEST=os.path.join(RAIZ,'medalhas');os.makedirs(DEST,exist_ok=True)
D=json.load(open(os.path.join(AQ,'medalhas-dados.json')));G=D['simbolos'];S=720;SAI=300
gold=(1.0,.76,.30);silver=(.88,.93,1.0);bronze=(.98,.60,.38)
def pts(f,n=360):return '<polygon points="'+' '.join('%.1f,%.1f'%(360+f(a)*math.sin(a),360-f(a)*math.cos(a)) for a in (2*math.pi*i/n for i in range(n)))+'"/>'
def reg(n,r,rot=0,q=.10):  # polígono regular de cantos macios
    k=math.pi/n
    return lambda a:r*((math.cos(k)/math.cos(((a-rot)%(2*k))-k))*(1-q)+q*1.0) if True else 0
C=lambda r,x=360,y=360:f'<circle cx="{x}" cy="{y}" r="{r}"/>'
esc=lambda r,n,h:(lambda a:r+h*math.cos(n*a))
def escudo(k):return f'<path transform="translate(360 372) scale({k}) translate(-360 -362)" d="M360 40C430 84 530 112 620 118V356C620 520 498 622 360 684C222 622 100 520 100 356V118C190 112 290 84 360 40Z" stroke="#fff" stroke-width="14" stroke-linejoin="round"/>'
F={ # forma: (corpo, campo)
 'circulo':(C(320),C(258)),'escudo':(escudo(1.0),escudo(.80)),
 'octo':(pts(reg(8,336,math.pi/8)),pts(reg(8,268,math.pi/8))),'hexa':(pts(reg(6,344,0)),pts(reg(6,276,0))),
 'flor':(pts(esc(312,10,12)),C(254)),'engrenagem':(pts(lambda a:304+20*max(-1,min(1,3*math.cos(16*a)))),C(248)),
 'penta':(pts(reg(5,356,0,.24)),pts(reg(5,284,0,.24))),'estrela':(pts(lambda a:306+26*abs(math.cos(6*a))**.7*1.2),C(250)),
 'quadra':(pts(reg(4,372,math.pi/4,.36)),pts(reg(4,298,math.pi/4,.36)))}
# modalidade: forma, esmalte (alto, baixo), cor de dentro do símbolo (alto, baixo), anel
CAT={'geral':('circulo',(24,150,150),(8,62,96),(255,214,110),(255,130,60),(255,120,84)),
 'streak':('escudo',(124,22,70),(48,8,54),(255,196,64),(240,44,52),(255,140,50)),
 'lift':('octo',(36,102,240),(12,34,132),(255,96,92),(206,26,64),(255,84,88)),
 'run':('hexa',(255,112,62),(196,30,72),(38,206,206),(8,110,150),(255,206,120)),
 'walk':('flor',(46,186,120),(8,88,82),(255,226,130),(250,150,60),(190,244,170)),
 'bike':('engrenagem',(255,184,48),(222,92,20),(40,120,236),(14,44,140),(60,60,72)),
 'cali':('penta',(20,176,214),(10,58,140),(255,150,70),(230,50,70),(255,206,90)),
 'hibrido':('quadra',(236,60,92),(40,70,210),(255,226,120),(255,150,50),(255,255,255)),
 'dupla':('circulo',(250,110,160),(150,30,120),(120,226,250),(30,120,210),(255,206,226)),
 'secret':('estrela',(84,64,196),(24,16,86),(255,200,90),(240,90,110),(120,230,240)),
 'ev':('estrela',(20,130,170),(8,40,96),(255,220,120),(250,120,70),(255,120,120))}
# datas e símbolos com cor própria
SIMB={'flame':((255,214,84),(240,50,40)),'ev_natal':((60,196,110),(10,104,66)),'tree':((60,196,110),(10,104,66)),'clover':((70,206,110),(10,110,70)),'ev_pascoa':((255,170,200),(150,110,230)),
 'ev_halloween':((255,160,40),(226,80,10)),'cake':((255,190,210),(230,80,130)),'crown':((255,90,110),(150,20,80)),'ev_independencia':((255,220,70),(240,170,20)),'ev_primavera':((255,150,200),(220,60,140)),'ev_arraia':((255,200,70),(240,70,40)),'star':((255,240,170),(255,176,50)),'owl':((255,190,110),(190,90,60)),'shieldheart':((255,110,130),(200,20,70)),'lock':((120,130,150),(60,66,84))}
FUNDO={'ev_natal':((226,44,56),(120,8,36)),'tree':((40,120,200),(10,40,110)),'ev_halloween':((70,40,110),(22,12,46)),'ev_independencia':((24,150,80),(6,74,60)),'ev_inverno':((60,150,240),(16,50,140)),'ev_arraia':((40,70,180),(16,20,80)),'ev_primavera':((60,180,120),(12,96,84)),'ev_anonovo':((44,48,150),(12,12,56)),'fireworks':((170,30,110),(50,8,60)),'uturn':((250,130,50),(180,40,50)),'sunrise':((255,140,70),(120,30,110)),'owl':((30,60,130),(8,14,50)),'hourglass':((30,160,160),(8,70,90)),'juggle':((220,60,130),(100,14,90)),'double':((226,60,60),(110,12,50)),'clover':((30,110,90),(6,44,50)),'cake':((110,70,210),(50,20,120)),'shieldheart':((36,110,220),(12,36,120)),'calseg':((90,80,110),(34,28,56)),'ev_carnaval':((160,50,190),(60,14,110)),'ev_pascoa':((110,200,230),(40,110,190)),'ev_retafinal':((60,66,84),(18,20,30)),'lock':((74,82,100),(34,38,50)),'crown':((90,40,170),(34,12,90))}
SEMFUNDO={'uturn','steps','hybrid','bike','ev_inverno','fireworks','ev_anonovo','road','juggle','pullbar','double','ev_evolucao','prup','hundred','dumbbell','ev_equilibrio'}
# símbolos redesenhados para relevo (os de linha fina sumiam em tamanho pequeno)
M_='fill="#fff"'
G.update({
 'dumbbell':f'<rect x="5.4" y="4.6" width="3.5" height="14.8" rx="1.3" {M_}/><rect x="15.1" y="4.6" width="3.5" height="14.8" rx="1.3" {M_}/><rect x="1.9" y="7.4" width="2.4" height="9.2" rx="1" {M_}/><rect x="19.7" y="7.4" width="2.4" height="9.2" rx="1" {M_}/><path d="M8.9 12h6.2" stroke-width="2.6"/>',
 'road':'<path d="M9 3.2h6L21.4 21H2.6Z"/><path d="M12 5.4v2.2M12 10v3M12 15.6v3.6"/>',
 'prup':f'<path d="M12 2.6L18.6 10H14.9V21H9.1V10H5.4Z"/><path d="M3 21v-5M21 21v-8" stroke-width="2.4"/>',
 'pair':'<circle cx="7.6" cy="7.4" r="3.1"/><circle cx="16.4" cy="7.4" r="3.1"/><path d="M1.8 20c0-4.6 2.4-7 5.8-7 2 0 3.5.8 4.4 2.2.9-1.4 2.4-2.2 4.4-2.2 3.4 0 5.8 2.4 5.8 7Z"/>',
 'hybrid':f'<rect x="6" y="2.6" width="2.4" height="8" rx=".9" {M_}/><rect x="15.6" y="2.6" width="2.4" height="8" rx=".9" {M_}/><rect x="3.4" y="4.2" width="1.6" height="4.8" rx=".7" {M_}/><rect x="19" y="4.2" width="1.6" height="4.8" rx=".7" {M_}/><path d="M8.4 6.6h7.2" stroke-width="2.1"/><path d="M1.6 17.4h4.6l2.2-4 3.4 8 2.6-6 1.4 2h6.6" stroke-width="2.1"/>',
 'flame':'<path d="M12.4 1.6c1 4.2 6.4 6.4 6.4 12.4a6.8 6.8 0 0 1-13.6 0c0-2.8 1.4-4.6 2.8-6 .4 1.8 1.4 2.8 2.4 3 .4-3 .4-6 2-9.4Z"/><path d="M12.2 11.6c.5 1.9 2.7 2.8 2.7 5a2.8 2.8 0 0 1-5.6 0c0-1.3.7-2 1.4-2.6.2.7.6 1 1 1.1.1-1.2.1-2.2.5-3.5Z" stroke-width="1.2"/>',
 'hundred':f'<text x="12" y="16.4" font-size="11.4" text-anchor="middle" {M_} stroke="none" textLength="19" lengthAdjust="spacingAndGlyphs">100</text><path d="M3 19.4h18M3 4.6h18" stroke-width="1.3"/>',
 'fireworks':'<path d="M9 8.6V2.6M9 12.4v6M7.1 10.5h-6M10.9 10.5h6M7.7 9.2L3.6 5.1M10.3 11.8l4.1 4.1M10.3 9.2l4.1-4.1M7.7 11.8l-4.1 4.1M18.6 15.2v-2M18.6 19v2M16.7 17.1h-2M20.5 17.1h2M17.3 15.8l-1.2-1.2M19.9 18.4l1.2 1.2M19.9 15.8l1.2-1.2M17.3 18.4l-1.2 1.2" stroke-width="1.6"/>',
 'uturn':'<path d="M6.4 21V10.2a5.4 5.4 0 0 1 10.8 0v4.6" stroke-width="2.8"/><path d="M12.4 12.6l4.8 4.8 4.8-4.8" stroke-width="2.8"/>',
 'double':G['double'].replace('<path d="M3.5','<path stroke-width="2.4" d="M3.5'),
 'ruler':'<path d="M2.6 16L16 2.6l5.4 5.4L8 21.4Z"/><path d="M6 12.6l2.6 2.6M9.2 9.4l1.7 1.7M12.4 6.2l2.6 2.6" stroke-width="1.4"/>',
 'bike':'<circle cx="5.6" cy="15.8" r="4.3"/><circle cx="18.4" cy="15.8" r="4.3"/><path d="M5.6 15.8L9.4 8h6l3 7.8M9.4 8l3 7.8h-6.8M12.4 15.8L15.4 8M8 5.4h3M15.4 8l-.8-3h2.6" stroke-width="1.7"/>',
 'pullbar':f'<path d="M1.6 3.4h20.8" stroke-width="2.3"/><circle cx="12" cy="8" r="2.3" {M_}/><path d="M6.4 3.6c.6 5 2.6 7.6 5.6 7.8 3-.2 5-2.8 5.6-7.8M12 12v5M12 17l-2.6 4.6M12 17l2.6 4.6" stroke-width="2.4"/>'})
G['ev_anonovo']=G['fireworks']
METAL={'comum':bronze,'rara':silver,'especial':gold}
fonte=base64.b64encode(open(os.path.join(RAIZ,'letras','archivo.woff2'),'rb').read()).decode()
CSS="@font-face{font-family:A;src:url(data:font/woff2;base64,"+fonte+");font-weight:100 900;font-stretch:62% 125%}text{font-family:A!important;font-weight:850}"
def env(rx,ry,rz):
    ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
    e=.22+.44*ss(-.9,.9,ry);e+=1.05*ss(.30,.46,ry)*(1-ss(.78,.95,ry))*ss(-.95,-.3,rx)*(1-.55*ss(.2,.8,rx))
    e+=.55*ss(-.55,-.42,ry)*(1-ss(-.30,-.16,ry));e-=.10*np.exp(-((ry-.02)/.13)**2);e+=.30*np.exp(-(ry/.20)**2-(rx/.30)**2)
    return np.clip(e,.03,2)
dome=lambda d,w:np.sqrt(np.clip(1-(1-np.clip(d/w,0,1))**2,0,1))
yy,xx=np.mgrid[0:S,0:S].astype(np.float32);ang=np.arctan2(yy-360,xx-360);rad=np.hypot(yy-360,xx-360)
def medalha(mk,nome,cat,nivel,simb,rot=None,q=88):
    forma,e1,e2,s1,s2,anel=CAT[cat];s1,s2=SIMB.get(simb,(s1,s2));e1,e2=FUNDO.get(simb,(e1,e2)) if cat in('secret','ev','geral','cali') or simb=='lock' else (e1,e2)
    met=METAL[nivel];co,ca=F[forma];rot=str(rot) if rot else ''
    B=mk(co);Fi=mk(ca)
    glifo=G.get(simb,'') if simb else ''
    e=12.4 if rot else 15.6;cy=278 if rot else 362
    tr=f'translate({360-12*e:.1f} {cy-12*e:.1f}) scale({e})'
    lin=re.sub(r'fill="currentColor"','fill="#fff"',glifo)
    R=mk(f'<g transform="{tr}" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+lin.replace('<text ','<text fill="#fff" ')+'</g>') if glifo else np.zeros((S,S),np.float32)
    P=np.zeros((S,S),np.float32);Pi=P
    if simb and simb not in SEMFUNDO:P2=mk(f'<g transform="{tr}" fill="#fff" stroke="none">'+re.sub(r'<text.*?</text>','',lin)+'</g>')
    else:P2=P
    T=np.zeros((S,S),np.float32)
    if rot:  # placa com o número: metal por fora, esmalte escuro por dentro, número em relevo
        n=len(rot);fs={1:176,2:164,3:138,4:112,5:96}.get(n,88);w=max(210,int(n*fs*.66)+96)
        P=mk(f'<rect x="{360-w/2}" y="436" width="{w}" height="166" rx="42"/>');Pi=mk(f'<rect x="{360-w/2+17}" y="452" width="{w-34}" height="134" rx="28"/>')
        T=mk(f'<text x="360" y="{519+fs*.355:.0f}" font-size="{fs}" text-anchor="middle" letter-spacing="-2" stroke="#fff" stroke-width="3">{rot}</text>')
        R=np.where(P>.02,T,R);P2=P2*(P<=.02);B=np.maximum(B,P)
    dB=edt(B>.5);dF=edt(Fi>.5);dFo=edt(Fi<=.5);dR=edt(R>.5)
    h=dome(dB,22)*24;h=h-12*(Fi>.5)*np.clip(dF/6,0,1)
    if nivel!='comum':h=h+2.6*np.maximum(0,np.cos(ang*(72 if nivel=='rara' else 60)))*(Fi<=.5)*np.exp(-((dFo-24)/7)**2)*(dB>10)
    g=(np.cos(ang*48)*.5+np.cos(rad*.20+np.cos(ang*12)*2.2)*.5)*.8 if nivel=='especial' else np.cos(ang*60)*.55 if nivel=='rara' else np.cos(rad*.26)*.45
    h=h+g*(Fi>.5)*(R<.5)*np.clip(dF/14,0,1)*(P<.5)
    if rot:
        dP=edt(P>.5);dPi=edt(Pi>.5);fora=edt(P<=.5);hp=16+dome(dP,12)*15-9*np.clip(dPi/5,0,1)*(Pi>.5);h=np.where(P>.5,hp,h)
    h=h+dome(dR,12)*17*(R>.02)
    h=gf(h,1.4);gy,gx=np.gradient(h);nz=1/np.sqrt(1+(gx*1.25)**2+(gy*1.25)**2);nx=-gx*1.25*nz;ny=gy*1.25*nz
    nx=nx+(xx-360)/360*.20;ny=ny-(yy-360)/360*.20;qn=np.sqrt(nx**2+ny**2+nz**2);nx/=qn;ny/=qn;nz/=qn
    e=env(2*nz*nx,2*nz*ny,2*nz*nz-1);img=np.stack([np.clip(e*met[i]+np.clip(e-1,0,1)*.75,0,1) for i in range(3)],-1);v=yy/S
    img=img*(1-.42*T[...,None])+np.clip(.62+.5*e,0,1)[...,None]*np.array([1,.97,.90])*.42*T[...,None]
    ao=1-.38*np.exp(-dF/9)*(Fi>.5)-.34*np.exp(-edt(R<=.5)/8)*(R<.5)
    if rot:ao=ao*(1-.45*np.exp(-fora/12)*(P<.5))
    ring=np.clip(1-np.abs(dF-20)/7,0,1)*(Fi>.5)*(P<.5)
    esm=[(Fi*(P<.5),e1,e2),(ring,anel,tuple(int(c*.8) for c in anel)),(P2,s1,s2)]+([(Pi,tuple(int(c*.42) for c in e1),tuple(int(c*.5) for c in e2))] if rot else [])
    for m,a,c in esm:
        m=gf(m.astype(np.float32),.6)*(1-R);col=np.stack([(a[i]*(1-v)+c[i]*v)/255 for i in range(3)],-1)
        sh=(.76+.33*(e-.35)+.10*g)[...,None]*ao[...,None];en=np.clip(col*sh*1.06+(np.clip(e-.95,0,1)*.30)[...,None],0,1);img=img*(1-m[...,None])+en*m[...,None]
    # brilho do esmalte: arco suave no alto
    luz=np.clip(1-np.hypot((xx-300)/250,(yy-190)/120),0,1)*.20*(Fi>.5)*(R<.5)*(P<.5);img=img+luz[...,None]
    img=np.clip(img,0,1)**.88;a=gf(B,.6);o=np.dstack([img[...,2],img[...,1],img[...,0],a]).astype(np.float32)*255
    o[...,:3]*=o[...,3:]/255;o=cv2.resize(o,(SAI,SAI),interpolation=cv2.INTER_AREA);o[...,:3]/=np.maximum(o[...,3:]/255,1e-3)
    cv2.imwrite(os.path.join(DEST,nome+'.webp'),np.clip(o,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
NV=json.load(open(os.path.join(AQ,'niveis.json')))
L=[(t[0],t[3],NV.get(t[0],t[4]),t[5],t[6] if len(t)>6 else None) for t in D['conquistas']]
L+=[(k.replace('_','-'),'ev','especial',k,None) for k in G if k.startswith('ev_')]
L+=[(f'base-{n}',c,n,None,None) for n,c in(('comum','geral'),('rara','geral'),('especial','geral'))]
L+=[('mes-bronze','geral','comum','calcheck',None),('mes-prata','geral','rara','calcheck',None),('mes-ouro','geral','especial','calcheck',None)]
L+=[('s-lock','secret','comum','lock',None),('s-medal','geral','comum','medal',None),('s-star','lift','rara','star',None),('s-crown','geral','especial','crown',None),('s-calendar','run','rara','calendar',None)]
def main(so):
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page(viewport={'width':S,'height':S});pg.set_content(f'<style>{CSS}</style><body style="margin:0;background:#000"><svg id=s width="{S}" height="{S}" fill="#fff" style="display:block"><text y="99">1º</text></svg>');pg.wait_for_function('document.fonts.status=="loaded"')
        ca={}
        def mk(s):
            if s in ca:return ca[s]
            pg.evaluate('t=>{document.getElementById("s").innerHTML=t}',s);r=cv2.imdecode(np.frombuffer(pg.screenshot(),np.uint8),0).astype(np.float32)/255
            if s in[x for f in F.values() for x in f]:ca[s]=r
            return r
        for m in L:
            if not so or m[0] in so:medalha(mk,*m)
        b.close()
if __name__=='__main__':main(set(sys.argv[1:]))
