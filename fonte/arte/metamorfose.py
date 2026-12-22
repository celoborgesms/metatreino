"""RC 36.22 — objetos reais da "Metamorfose" (montagem do plano). Cada um é modelado em relevo sobre o MESMO contorno
do traço (quadro 100 x 100 de MT_FORMAS, parte 97) e iluminado como em estúdio. Arte própria, sem fotos.
Uso: python3 fonte/arte/metamorfose.py [nome...]   (precisa: pip install cairocffi opencv-python-headless numpy)"""
import os, sys, math, numpy as np, cv2, cairocffi as cairo
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); FONTE = 'Archivo'
K = 12; N = 116*K                                     # px por unidade; o quadro vai de -8 a 108
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); X = (xx + .5)/K - 8; Y = (yy + .5)/K - 8
rnd = np.random.default_rng(7)
def hexa(c): return np.array([(int(c[i:i+2], 16)/255)**2.2 for i in (1, 3, 5)], np.float32)
def pinta(f):
    s = cairo.ImageSurface(cairo.FORMAT_A8, N, N); c = cairo.Context(s); c.scale(K, K); c.translate(8, 8); c.set_source_rgba(1, 1, 1, 1); f(c); s.flush()
    return np.frombuffer(s.get_data(), np.uint8).reshape(N, s.get_stride())[:, :N].astype(np.float32)/255
def poli(p): return pinta(lambda c: ([c.line_to(*q) for q in p], c.fill()))
def liso(p, fechado=True, n=14):                       # curva suave pelos pontos
    o = []; m = len(p)
    for i in range(m if fechado else m - 1):
        g = lambda k: np.array(p[k % m] if fechado else p[min(max(k, 0), m - 1)], float); a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    if not fechado: o.append(np.array(p[-1], float))
    return o
def ret(x0, y0, x1, y1, r):
    def f(c):
        c.new_path(); c.arc(x1-r, y0+r, r, -math.pi/2, 0); c.arc(x1-r, y1-r, r, 0, math.pi/2); c.arc(x0+r, y1-r, r, math.pi/2, math.pi); c.arc(x0+r, y0+r, r, math.pi, 1.5*math.pi); c.close_path(); c.fill()
    return pinta(f)
def traco(p, w): return pinta(lambda c: (c.set_line_width(w), c.set_line_cap(1), c.set_line_join(1), [c.line_to(*q) for q in p], c.stroke()))
def texto(t, x, y, tam, peso=True, giro=0):
    def f(c):
        c.select_font_face(FONTE, 0, 1 if peso else 0); c.set_font_size(tam); e = c.text_extents(t); c.translate(x, y); c.rotate(giro); c.move_to(-e[2]/2 - e[0], -e[3]/2 - e[1]); c.show_text(t)
    return pinta(f)
def disco(cx, cy, r): return np.clip((r - np.hypot(X-cx, Y-cy))*K + .5, 0, 1)
def dentro(m): return cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5)/K
def bl(a, s): return cv2.GaussianBlur(a, (0, 0), s*K)
def suave(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def tubo(m, r): d = np.minimum(dentro(m), r); return np.sqrt(np.maximum(r*r - (r-d)**2, 0))
def chanfro(m, b, h): return h*np.sin(np.clip(dentro(m)/b, 0, 1)*math.pi/2)
def ruido(s, amp): g = cv2.GaussianBlur(rnd.standard_normal((N, N)).astype(np.float32), (0, 0), s); return g/g.std()*amp

def normal(h, s=.12):
    h = bl(h.astype(np.float32), s); gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3)/8*K; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3)/8*K
    n = np.dstack([-gx, -gy, np.ones_like(h)]); return n/np.linalg.norm(n, axis=2, keepdims=True)
def caixa(a, b, ca, cb, la, lb, e): return suave(la+e, la-e, np.abs(a-ca))*suave(lb+e, lb-e, np.abs(b-cb))
def estudio(r, asp):                                   # o que o metal reflete: teto claro, duas luzes de estúdio, chão escuro
    x, y, z = r[..., 0], r[..., 1], r[..., 2]; e = .06 + .30*asp
    v = .05 + .42*suave(.25, -.85, y) + .34*suave(.35, .98, z)*suave(.5, -.25, y) - .10*np.exp(-((y-.22)/.16)**2) + .16*suave(.45, .95, y)
    v = v + 1.9*caixa(x, y, -.42, -.55, .30, .20, e) + 1.15*caixa(x, y, .74, -.12, .10, .46, e*.8) + .45*caixa(x, y, -.80, .30, .07, .40, e*.8)
    return v
class Obj:
    def __init__(s): s.a = np.zeros((N, N), np.float32); s.cor = np.zeros((N, N, 3), np.float32)
    def luz(s, n, cor, metal, asp, brilho):
        cor = np.broadcast_to(np.asarray(cor, np.float32), (N, N, 3)); d = lambda v: np.clip((n*(np.array(v, np.float32)/np.linalg.norm(v))).sum(2), 0, 1)
        dif = .13 + .15*np.clip(-n[..., 1], 0, 1) + .92*d((-.5, -.72, .62)) + .20*d((.8, .1, .5))
        r = 2*n[..., 2:3]*n - np.array([0, 0, 1], np.float32); amb = estudio(r, asp); fr = (1-np.clip(n[..., 2], 0, 1))**4
        h = np.array((-.5, -.72, 1.62), np.float32); h /= np.linalg.norm(h); esp = np.clip((n*h).sum(2), 0, 1)**(2/(asp*asp + .004))*brilho
        die = cor*dif[..., None] + ((.028 + .5*fr)*amb*brilho*(1-asp*.8) + esp*1.5*(1-asp)**2)[..., None]; met = cor*(amb*1.25 + .08)[..., None]
        return die*(1-metal) + met*metal
    def poe(s, m, h, cor, metal=0., asp=.5, brilho=1., sombra=.55, desl=(.7, 1.1), sig=1.1, sua=.12, rel=None):
        if sombra and s.a.max() > 0:
            M = np.float32([[1, 0, desl[0]*K], [0, 1, desl[1]*K]]); sh = bl(cv2.warpAffine(m, M, (N, N)), sig); s.cor *= (1 - sombra*sh*(1-m*0))[..., None]
        n = normal(h, sua)
        if rel is not None: q = normal(rel, .03); n = n + np.dstack([q[..., 0], q[..., 1], np.zeros_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        c = s.luz(n, cor, metal, asp, brilho); m3 = m[..., None]; s.cor = s.cor*(1-m3) + c*m3; s.a = s.a + m - s.a*m; return s
    def tinta(s, m, cor, f=1.): m3 = (m*f)[..., None]; s.cor = s.cor*(1-m3) + hexa(cor)*s.base()*m3
    def base(s): return .92
    def escurece(s, m, f): s.cor *= (1 - f*m)[..., None]
    def salva(s, nome):
        c = s.cor; c = np.maximum(c, 0)*1.22; c = c*(1 + c/4)/(1 + c*.46); c = np.clip(c, 0, 1)**(1/2.2); c = c + .30*(c*c*(3-2*c) - c); a = s.a
        im = np.dstack([c[..., ::-1]*a[..., None], a]); im = cv2.resize(im, (696, 696), interpolation=cv2.INTER_AREA); al = im[..., 3:4]
        im[..., :3] = np.where(al > 1e-3, im[..., :3]/np.maximum(al, 1e-3), 0); d = os.path.join(RAIZ, 'metamorfose'); os.makedirs(d, exist_ok=True)
        cv2.imwrite(os.path.join(d, nome + '.webp'), (np.clip(im, 0, 1)*255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86]); print(nome)
FERRO = hexa('#2b2f33'); BORR = hexa('#1c1f22'); ACO = np.array([.80, .83, .86], np.float32); OURO = np.array([.95, .70, .30], np.float32)

# ---------- peças torneadas em torno de um eixo horizontal (halter e barra) ----------
def torno(o, x0, x1, R, b, cor, metal=0., asp=.4, brilho=1., sombra=.6, estria=0, cy=50, **k):
    e = np.clip(np.minimum(X-x0, x1-X), 0, b); r = R - b + np.sqrt(np.maximum(b*b - (b-e)**2, 0)); q = r*r - (Y-cy)**2; h = np.sqrt(np.maximum(q, 0))
    m = np.clip((r - np.abs(Y-cy))*K + .5, 0, 1)*np.clip((X-x0)*K + .5, 0, 1)*np.clip((x1-X)*K + .5, 0, 1); rel = None
    if estria: u = np.arcsin(np.clip((Y-cy)/R, -1, 1))*R; rel = .055*(np.abs(np.sin((X+u)*math.pi/estria)) + np.abs(np.sin((X-u)*math.pi/estria)))
    return o.poe(m, h, cor, metal, asp, brilho, sombra, desl=(0, .5), sig=1.0, sua=.08, rel=rel, **k)
def halter():
    o = Obj(); torno(o, 27, 73, 4.5, .4, ACO, 1, .30); torno(o, 34, 66, 4.55, .3, ACO*.82, 1, .42, estria=.95, sombra=0)
    for a, b in ((23, 27), (73, 77)): torno(o, a, b, 10, .8, ACO, 1, .22)
    for a, b in ((16, 23), (77, 84)): torno(o, a, b, 20, 1.3, BORR, 0, .42, 1.1)
    for a, b in ((6, 16), (84, 94)): torno(o, a, b, 28, 1.8, BORR, 0, .40, 1.1)
    for x in (9.2, 89.2): torno(o, x, x+1.6, 28.05, .25, hexa('#1fbf83'), 0, .35, 1, 0)
    return o
def barra():
    o = Obj(); torno(o, 31, 69, 2.5, .3, ACO, 1, .25)
    for a, b in ((35, 46), (54, 65)): torno(o, a, b, 2.55, .2, ACO*.8, 1, .42, estria=.7, sombra=0)
    for a, b in ((2, 10), (90, 98)): torno(o, a, b, 3, .5, ACO, 1, .20)
    for a, b in ((10, 14), (86, 90)): torno(o, a, b, 10, .8, ACO*.9, 1, .28)
    for a, b in ((27, 31), (69, 73)): torno(o, a, b, 10, .8, ACO, 1, .22)
    for a, b in ((22, 27), (73, 78)): torno(o, a, b, 20, 1.2, hexa('#e8b21c'), 0, .38)
    for a, b in ((14, 22), (78, 86)): torno(o, a, b, 26, 1.7, hexa('#c8202b'), 0, .36)
    for x in (17.3, 81.3): torno(o, x, x+1.4, 26.05, .2, hexa('#f4f4f2'), 0, .4, 1, 0)
    return o
def anilha():
    o = Obj(); r = np.hypot(X-50, Y-50); m = disco(50, 50, 36)
    h = np.interp(r, [0, 10, 11.2, 15.5, 17.3, 28.6, 30.4, 33.2, 34.8, 36], [2.6, 2.6, 3.1, 3.1, 1.2, 1.2, 3.0, 3.0, 2.3, 0]).astype(np.float32)
    al = np.zeros((N, N), np.float32)
    for g in (0, 120, 240):
        t = math.radians(g); u = (X-50)*math.cos(t) + (Y-50)*math.sin(t); v = -(X-50)*math.sin(t) + (Y-50)*math.cos(t); q = np.hypot(np.maximum(np.abs(u)-4.6, 0), np.abs(v+22.9)); al = np.maximum(al, np.clip((3.0-q)*K+.5, 0, 1))
    b = np.clip(dentro(1-al)/1.0, 0, 1); h = h - 1.1*(1-np.sin(b*math.pi/2)); rel = ruido(2.2, .012)
    o.poe(m*(1-al), h, hexa('#1f5fd0'), 0, .40, 1.0, 0, sua=.35, rel=rel)
    t1 = texto('20 KG', 50, 73.2, 6.6); t1 = np.maximum(t1, 0); o.poe(t1, chanfro(t1, .35, .35), hexa('#f5f6f4'), 0, .45, 1, .5, (.25, .4), .3)
    c = disco(50, 50, 10); hh = np.interp(r, [0, 5.4, 6.2, 9, 10], [0, 0, 1.0, 1.0, .1]).astype(np.float32); o.poe(c, hh, ACO, 1, .22, 1, .45, (.2, .5), .6)
    f = disco(50, 50, 5.4); o.cor *= (1-f)[..., None]; o.a *= 1-f; return o
def kettlebell():
    o = Obj()
    fora = pinta(lambda c: (c.arc(50, 30, 15, math.pi, 2*math.pi), c.line_to(63.4, 42), c.line_to(36.6, 42), c.close_path(), c.fill())); furo = pinta(lambda c: (c.arc(50, 31.5, 9, math.pi, 2*math.pi), c.line_to(59, 44), c.line_to(41, 44), c.close_path(), c.fill()))
    al = fora*(1-furo); o.poe(al, tubo(al, 3.0), ACO*.92, 1, .30, sua=.2, rel=ruido(1.6, .004))
    r = np.hypot(X-50, Y-62); m = disco(50, 62, 27); h = np.sqrt(np.maximum(27**2 - r*r, 0)); o.poe(m, h, hexa('#e6a817'), 0, .34, 1, .5, (0, -1.0), 1.2, sua=.1, rel=ruido(3, .012))
    p = disco(50, 63, 14.5); hp = -.5*(1-np.clip(dentro(p)/.8, 0, 1)); o.poe(p, h - .4 + hp, hexa('#20242a'), 0, .5, .8, 0, sua=.1)
    for t, y, s in (('16', 60.8, 12.5), ('KG', 70.6, 5)): q = texto(t, 50, y, s); o.poe(q, h, hexa('#f3f4f2'), 0, .5, .7, 0, sua=.1)
    o.escurece(m*suave(82, 90, Y), .45); return o
def ficha():
    o = Obj(); m = ret(22, 16, 78, 90, 7); veio = bl(cv2.resize(rnd.standard_normal((N, 40)).astype(np.float32), (N, N)), .1)
    o.poe(m, chanfro(m, 1.6, 1.5), hexa('#2a3138'), 0, .45, 1, 0)
    pg = ret(26.5, 22, 73.5, 85.5, 1.2); o.poe(pg, chanfro(pg, .4, .25), hexa('#f6f4ee'), 0, .8, .3, .6, (.5, .8), .7); s = lambda q, c, f=1: o.tinta(q, c, f)
    s(ret(31, 27.5, 57, 30.7, .8), '#24323a'); s(ret(60, 27.8, 69, 30.4, .8), '#1fbf83')
    for i in range(4):
        y = 40 + i*11.6; cx = ret(31, y-3.6, 38.2, y+3.6, 1.4)
        if i < 3: s(cx, '#1fbf83'); s(traco([(32.6, y+.1), (34.2, y+1.8), (36.8, y-1.7)], 1.1), '#ffffff')
        else: s(cx, '#c9cfcb'); s(ret(32, y-2.6, 37.2, y+2.6, .8), '#f6f4ee')
        s(ret(42, y-2.5, 42 + (24, 19, 26, 21)[i], y-.6, .6), '#3b474e'); s(ret(42, y+1.1, 42 + (14, 17, 12, 15)[i], y+2.6, .6), '#aab4b2')
    b = ret(36, 11.5, 64, 21, 2.4); o.poe(b, tubo(b, 2.6)*.9, ACO, 1, .24, 1, .6, (.2, 1), .8, sua=.25)
    t = ret(42.5, 7, 57.5, 14.5, 3.2)*(1-disco(50, 11, 1.9)); o.poe(t, tubo(t, 1.8), ACO, 1, .20, 1, .5, (.1, .5), .5, sua=.2); return o
def pino():
    o = Obj(); pt = liso([(50+26*math.cos(math.radians(a)), 38+26*math.sin(math.radians(a))) for a in range(150, 391, 12)] , False) + [np.array(q) for q in ((60, 74), (51.6, 90.6), (50, 91.8), (48.4, 90.6), (40, 74))]
    sb = np.exp(-(((X-50)/13)**2 + ((Y-93)/2.4)**2)*1.6)*.55; o.a = sb.astype(np.float32)
    m = poli(pt); d = dentro(m); h = 9*np.sin(np.clip(d/15, 0, 1)*math.pi/2); r = np.hypot(X-50, Y-38); h = h - 2.2*suave(17.6, 15, r); o.cor *= (1-m)[..., None]
    o.poe(m, h, hexa('#d8232f'), 0, .26, 1.2, 0, sua=.5); c = disco(50, 38, 15); o.poe(c, chanfro(c, 1, .3), hexa('#f7f7f4'), 0, .5, .6, 0)
    o.escurece(c*(1-bl(disco(50.4, 39.2, 14.6), .7)), .7)
    ms = ret(42.4, 27.2, 44.2, 49.6, .8); o.poe(ms, tubo(ms, .9), ACO*.6, 1, .3, 1, .3, (.3, .4), .4)
    for i in range(5):
        for j in range(4):
            q = pinta(lambda c: (c.rectangle(44.2 + i*2.7, 28 + j*2.7, 2.72, 2.72), c.fill())); o.tinta(q, '#16191c' if (i+j) % 2 == 0 else '#ffffff')
    o.escurece(ret(44.2, 28, 57.7, 38.8, .1)*(.5 + .5*np.sin((X-44)*.9 + .4)), .22); return o
def tenis():
    o = Obj(); C = [(10, 73), (8, 66), (7.6, 56), (9, 46), (11.5, 37), (16.5, 35), (24, 39), (32, 40), (39, 36), (44, 30), (49, 26.6), (54, 30), (58, 38), (64, 45.6), (73, 51), (84, 55), (92.6, 60), (96, 66), (94, 71.4), (88, 74), (50, 74.4)]
    tudo = poli(liso(C)); cab = poli(liso([(6, 34), (30, 60), (60, 62.5), (100, 63), (100, 20), (6, 20)], False)); faz = poli([(0, 0), (110, 0), (110, 66.4), (60, 65.4), (30, 64.2), (0, 62.4)])*tudo
    d = dentro(faz); vol = 8*np.sin(np.clip(d/15, 0, 1)*math.pi/2); trama = .05*np.sin(X*7.5)*np.sin(Y*7.5 + np.sin(X*3.7)*.6)
    o.poe(faz, vol, hexa('#ef5a2f'), 0, .72, .55, 0, sua=.5, rel=trama.astype(np.float32))
    def painel(p, cor, asp=.5, lis=True, rel=None, b=.35): m = poli(liso(p) if lis else p)*faz; o.poe(m, vol + chanfro(m, .7, b), hexa(cor), 0, asp, .8, .35, (.2, .5), .5, sua=.3, rel=rel)
    boca = poli(liso([(10, 40), (12, 35), (17, 33.4), (25, 37.6), (32, 38.6), (39, 34.6), (45, 28), (49, 25), (51, 29), (45, 37), (37, 43), (27, 44), (17, 42)]))*faz; o.poe(boca, vol + tubo(boca, 2.4)*.7, hexa('#23303a'), 0, .75, .5, .4, (0, .7), .7, sua=.4)
    painel([(5, 46), (12, 45), (19, 49), (24, 57), (26, 68), (5, 68)], '#1f2c36', .38); painel([(78, 50), (86, 53), (100, 60), (100, 68), (70, 68), (72, 60)], '#1f2c36', .42)
    lg = [(45.5, 33.5), (52, 27.8), (55.6, 31), (60, 40), (66, 47.2), (61, 51.6), (55, 48), (49.6, 41)]; painel(lg, '#2b3a45', .6)
    pic = [(30, 60.8), (37.6, 48.6), (42.8, 55.4), (47.6, 44.2), (56.4, 61.6)]; mk = traco(pic, 2.7)*faz; o.poe(mk, vol + chanfro(mk, .5, .4), hexa('#ffffff'), 0, .4, .9, .4, (.2, .45), .4, sua=.2)
    for i in range(5):
        a = (47.2 + i*3.1, 36.6 + i*3.0); b = (53.4 + i*2.9, 32.2 + i*4.0); q = traco([a, ((a[0]+b[0])/2 + .5, (a[1]+b[1])/2 - .9), b], 1.55); o.poe(q, vol + tubo(q, .75), hexa('#f5f6f3'), 0, .7, .5, .55, (.15, .6), .35, sua=.1, rel=(.03*np.sin((X+Y)*9)).astype(np.float32))
    sola = tudo*(1-faz); sola = np.maximum(sola, poli(liso([(8.4, 63), (30, 64.2), (60, 65.4), (95.6, 65.4), (96, 68), (94, 71.4), (88, 74), (50, 74.4), (10, 73.6), (8, 68)]))*tudo)
    lin = .10*np.sin(Y*5.2)*suave(72.4, 71.6, Y); o.poe(sola, chanfro(sola, 3.2, 3), hexa('#f3f3ee'), 0, .55, .6, .5, (0, -.8), .7, sua=.3, rel=lin.astype(np.float32))
    ped = tudo*np.clip((Y-72.1)*K, 0, 1); o.poe(ped, chanfro(ped, .8, .6), hexa('#1b2329'), 0, .6, .6, .3, (0, -.3), .3)
    for x in range(12, 92, 5): o.escurece(tudo*pinta(lambda c: (c.rectangle(x, 73.2, .9, 2), c.fill())), .75)
    return o
def pista():
    o = Obj(); q = np.hypot(np.maximum(np.abs(X-50)-20, 0), Y-50); m = np.clip((22-q)*K+.5, 0, 1); g = np.clip((10-q)*K+.5, 0, 1); grao = ruido(1.1, .030) + ruido(3, .015)
    o.poe(m, np.interp(q, [0, 20.8, 22], [1.6, 1.6, .2]).astype(np.float32), hexa('#b8432c')*(1 + 1.6*grao)[..., None], 0, .8, .4, 0, sua=.25, rel=grao*.6)
    faixa = .5 + .5*np.sign(np.sin((X-50)*math.pi/5)); gr = hexa('#2f8a43')*(1-faixa)[..., None] + hexa('#3aa353')*faixa[..., None]; o.poe(g, chanfro(g, .6, -.4), gr*(1 + 2.4*ruido(1.4, .05))[..., None], 0, .9, .25, 0, rel=ruido(1.2, .03))
    for r in (21.3, 18.6, 15.9, 13.2, 10.4): o.tinta(np.clip((.24 - np.abs(q-r))*K + .5, 0, 1), '#f7f5ef')
    ch = m*(1-g)*(Y < 50)
    for i in range(2):
        for j in range(12): o.tinta(ch*pinta(lambda c: (c.rectangle(48 + i*2, 28 + j*1, 2, 1), c.fill())), '#14171a' if (i+j) % 2 else '#ffffff')
    o.escurece(m*suave(40, 74, Y), .22); o.cor *= (1 + .18*suave(60, 20, X + Y*.9))[..., None]; return o
def cronometro():
    o = Obj(); r = np.hypot(X-50, Y-56)
    def eixo(x0, x1, y0, y1, b, estria=0):
        e = np.clip(np.minimum(Y-y0, y1-Y), 0, b); R = (x1-x0)/2 - b + np.sqrt(np.maximum(b*b-(b-e)**2, 0)); u = X-(x0+x1)/2; m = np.clip((R-np.abs(u))*K+.5, 0, 1)*np.clip((Y-y0)*K+.5, 0, 1)*np.clip((y1-Y)*K+.5, 0, 1); a = np.arcsin(np.clip(u/((x1-x0)/2), -1, 1)); return m, np.sqrt(np.maximum(R*R-u*u, 0)), (.16*np.abs(np.sin(a*12))).astype(np.float32) if estria else None
    m, h, _ = eixo(45, 55, 21, 30, .4); o.poe(m, h, ACO*.85, 1, .3); m, h, e = eixo(43, 57, 14.6, 22.2, 1.4, 1); o.poe(m, h, ACO, 1, .22, rel=e)
    t = math.radians(43); u = (X-50)*math.cos(t) + (Y-56)*math.sin(t); v = -(X-50)*math.sin(t) + (Y-56)*math.cos(t); m = np.clip((2.3-np.abs(u))*K+.5, 0, 1)*np.clip((v+36.4)*K+.5, 0, 1)*np.clip((-27-v)*K+.5, 0, 1); o.poe(m, np.sqrt(np.maximum(5.4-u*u, 0)), ACO*.9, 1, .25)
    c = disco(50, 56, 30); h = np.interp(r, [0, 23.4, 24.2, 25.4, 27.6, 29.2, 30], [0, 0, 1.3, 2.5, 2.7, 1.7, 0]).astype(np.float32); o.poe(c, h, ACO, 1, .18, 1, .5, (0, -.6), .8, sua=.35)
    d = disco(50, 56, 24); o.poe(d, 0*h, hexa('#12181c'), 0, .8, .2, 0)
    for i in range(60):
        a = i*math.pi/30; g = i % 5 == 0; r1 = 19.4 if g else 21.2; o.tinta(traco([(50+q*math.sin(a), 56-q*math.cos(a)) for q in (r1, 22.8)], .8 if g else .32), '#f4f6f4' if g else '#9aa6a5')
    for t2, a in (('60', 0), ('15', 90), ('30', 180), ('45', 270)): a = math.radians(a); o.tinta(texto(t2, 50+15.6*math.sin(a), 56-15.6*math.cos(a), 5), '#f4f6f4')
    o.escurece(d*(1-bl(disco(50.3, 57.6, 23.4), 1.0)), .8); vid = d*disco(38, 34, 27)*(1-disco(43, 45, 24)); o.cor += (bl(vid, .5)*d*.09)[..., None]; return o
if __name__ == '__main__':
    T = dict(anilha=anilha, halter=halter, barra=barra, kettlebell=kettlebell, ficha=ficha, pino=pino, tenis=tenis, pista=pista, cronometro=cronometro)
    for n in sys.argv[1:] or T: T[n]().salva(n)
