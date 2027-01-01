# Cenarios novos do MetaTreino em 3D (Blender/Cycles). uso: python cena.py <cena> <clima> <saida.png> [amostras] [escala] [pc]
# Unidades do app: x = 500 + F*X/Y ; y = 692 + F*(H-Z)/Y  (largura da tela = 1000). O chao ocupa y de 460 a 1200.
import bpy, sys, math, random
import numpy as np
from mathutils import Vector
CENA, CLIMA, SAIDA = sys.argv[1:4]
AM = int(sys.argv[4]) if len(sys.argv) > 4 else 64
ESC = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
PCV = len(sys.argv) > 6 and sys.argv[6] == 'pc'
F, H, HZ = 1100.0, 2.4, (624.0 if PCV else 692.0); XC = 1150.0 if PCV else 500.0
rng = np.random.default_rng(7); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; COL = S.collection

# ---------- materiais ----------
def nos(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; N = m.node_tree; b = N.nodes.get('Principled BSDF') or N.nodes.new('ShaderNodeBsdfPrincipled')
    return m, N, b
def srgb(h):
    h = h.lstrip('#'); v = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in v) + (1,)
def liso(nome, cor, rug=.6, metal=0, emite=0):
    m, N, b = nos(nome); b.inputs['Base Color'].default_value = srgb(cor); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if emite: b.inputs['Emission Color'].default_value = srgb(cor); b.inputs['Emission Strength'].default_value = emite
    return m
def madeira(nome, c1, c2, eixo=(1, 9, 9), rug=.7):
    m, N, b = nos(nome); L = N.links; n = N.nodes
    tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = eixo
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 7; no.inputs['Distortion'].default_value = .7
    oi = n.new('ShaderNodeObjectInfo'); ad = n.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; L.new(tc.outputs['Object'], ad.inputs[0]); L.new(oi.outputs['Location'], ad.inputs[1])
    L.new(ad.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], no.inputs['Vector'])
    cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = srgb(c1); cr.color_ramp.elements[1].color = srgb(c2); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[1].position = .72
    L.new(no.outputs[0], cr.inputs[0]); hs = n.new('ShaderNodeHueSaturation'); mr = n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .78; mr.inputs['To Max'].default_value = 1.15
    L.new(oi.outputs['Random'], mr.inputs['Value']); L.new(mr.outputs[0], hs.inputs['Value']); L.new(cr.outputs[0], hs.inputs['Color']); L.new(hs.outputs[0], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; L.new(no.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Roughness'].default_value = rug; return m
def granulado(nome, c1, c2, esc=90, rug=.85):
    m, N, b = nos(nome); L = N.links; n = N.nodes; tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc; no.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], no.inputs['Vector'])
    cr = n.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = srgb(c1); cr.color_ramp.elements[1].color = srgb(c2); cr.color_ramp.elements[0].position = .35; cr.color_ramp.elements[1].position = .65; L.new(no.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rug; return m
def corVert(nome, rug=.75, trans=.0):
    m, N, b = nos(nome); a = N.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Cor'; N.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug
    if trans:
        t = N.nodes.new('ShaderNodeBsdfTranslucent'); N.links.new(a.outputs[0], t.inputs[0]); mx = N.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; o = next(x for x in N.nodes if x.type == 'OUTPUT_MATERIAL'); N.links.new(b.outputs[0], mx.inputs[1]); N.links.new(t.outputs[0], mx.inputs[2]); N.links.new(mx.outputs[0], o.inputs[0])
    return m
M = dict(
    poste=madeira('poste', '#8a6c52', '#b39275', (9, 9, 1)), viga=madeira('viga', '#86694f', '#a98a6c', (1, 9, 9)), forro=madeira('forro', '#7d5f48', '#a07f62', (9, 1, 9)), deck=madeira('deck', '#a88d70', '#cfb698', (1, 12, 12)),
    ripa=madeira('ripa', '#8b6b50', '#b28f6e', (1, 12, 12)), banco=madeira('banco', '#a87a50', '#cc9c6c', (1, 12, 12)), telha=liso('telha', '#262b30', .55), preto=liso('preto', '#17191c', .5), borracha=granulado('borracha', '#15181c', '#22262b', 160),
    amarelo=liso('amarelo', '#e0a51c', .35), aco=liso('aco', '#aeb6bd', .28, .9), anil=liso('anil', '#6c7f97', .4, .3), assento=liso('assento', '#22312f', .5), ouro=liso('ouro', '#c8962a', .4, .5),
    pista=granulado('pista', '#3b93cd', '#56a8de', 140), linha=liso('linha', '#f2f5f7', .7), ciclo=granulado('ciclo', '#c06a4a', '#d4805f', 140), areia=granulado('areia', '#b99b74', '#d8bd95', 60, .95), pedra=granulado('pedra', '#8f9394', '#c3c5c3', 6, .9), terra=granulado('terra', '#3f4412', '#565a1a', 14, 1),
    grama=corVert('grama', .8, .35), folha=corVert('folha', .6, .25), luz=liso('luz', '#ffd9a0', .4, 0, 0), azulb=liso('azulb', '#3aa0cf', .3), pneu=liso('pneu', '#121316', .7), couro=liso('couro', '#2a1f19', .6))

# ---------- formas ----------
def obj(nome, V, Fc, mat, cor=None, suave=False):
    me = bpy.data.meshes.new(nome); V = np.asarray(V, dtype=np.float32); Fc = np.asarray(Fc, dtype=np.int32); k = Fc.shape[1]
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(Fc.size); me.loops.foreach_set('vertex_index', Fc.ravel()); me.polygons.add(len(Fc)); me.polygons.foreach_set('loop_start', np.arange(0, Fc.size, k, dtype=np.int32))
    try: me.polygons.foreach_set('loop_total', np.full(len(Fc), k, dtype=np.int32))
    except Exception: pass
    me.update(calc_edges=True)
    if cor is not None:
        a = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(cor, dtype=np.float32).ravel())
    me.materials.append(M[mat]); o = bpy.data.objects.new(nome, me); COL.objects.link(o)
    if suave: me.polygons.foreach_set('use_smooth', np.ones(len(Fc), dtype=bool))
    return o
def caixa(x, y, z, sx, sy, sz, mat, rz=0, rx=0, ry=0, bev=.012):
    V = [(a*sx/2, b*sy/2, c*sz/2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; Fc = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj('cx', V, Fc, mat); o.location = (x, y, z); o.rotation_euler = (rx, ry, rz)
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = min(bev, min(sx, sy, sz)*.3); m.segments = 2
    return o
def tubo(p, q, r, mat, n=14, r2=None):
    p, q = Vector(p), Vector(q); d = q - p; L = d.length; V = []; Fc = []
    for z, rr in ((0, r), (L, r2 if r2 is not None else r)): V += [(rr*math.cos(t*2*math.pi/n), rr*math.sin(t*2*math.pi/n), z) for t in range(n)]
    Fc = [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]; c0 = len(V); V += [(0, 0, 0), (0, 0, L)]; Fc += [(c0, (i+1) % n, i, i) for i in range(n)] + [(c0+1, n+i, n+(i+1) % n, n+(i+1) % n) for i in range(n)]
    V2 = V; T = [f[:3] if f[2] == f[3] else f for f in Fc]; me = bpy.data.meshes.new('tb'); me.from_pydata(V2, [], T); me.materials.append(M[mat]); o = bpy.data.objects.new('tb', me); COL.objects.link(o)
    o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for pl in me.polygons: pl.use_smooth = len(pl.vertices) == 4
    return o
def rosca(c, R, r, mat, eixo='y', rz=0, n=40, k=10):
    V = []; Fc = []
    for i in range(n):
        a = i*2*math.pi/n
        for j in range(k): b = j*2*math.pi/k; rr = R + r*math.cos(b); V.append((rr*math.cos(a), r*math.sin(b), rr*math.sin(a)))
    Fc = [(i*k+j, ((i+1) % n)*k+j, ((i+1) % n)*k+(j+1) % k, i*k+(j+1) % k) for i in range(n) for j in range(k)]
    o = obj('rs', V, Fc, mat, suave=True); o.location = c; o.rotation_euler = (0, 0, rz); return o

# ---------- caminhos ----------
def curva(P, n=260, fecha=False):
    P = [np.array(p, float) for p in P]; out = []
    Q = ([P[-1]] + P + P[:2]) if fecha else [2*P[0]-P[1]] + P + [2*P[-1]-P[-2]]
    m = len(Q)-3
    for s in range(m):
        a, b, c, d = Q[s:s+4]
        for t in np.linspace(0, 1, n//m, endpoint=False): out.append(.5*((2*b) + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t**3))
    if not fecha: out.append(P[-1])
    return np.array(out)
def normais(C, fecha=False):
    T = np.roll(C, -1, 0) - np.roll(C, 1, 0) if fecha else np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; return np.stack([-T[:, 1], T[:, 0]], 1)
def fita(C, N, a, b, z, mat, i0=0, i1=None, fecha=False):
    c, n = C[i0:i1], N[i0:i1]; V = np.concatenate([np.c_[c+n*a, np.full(len(c), z)], np.c_[c+n*b, np.full(len(c), z)]]); k = len(c); r = range(k if fecha else k-1)
    return obj('fita', V, [(i, (i+1) % k, k+(i+1) % k, k+i) for i in r], mat)
CAM = []   # (pontos, meia largura) para nao nascer grama em cima
def dist(P, C):
    d = np.full(len(P), 1e9)
    for i in range(0, len(C), 3): d = np.minimum(d, np.hypot(P[:, 0]-C[i, 0], P[:, 1]-C[i, 1]))
    return d
def pistaCorrida(P, w=1.15, fecha=True):
    C = curva(P, 420, fecha); N = normais(C, fecha); fita(C, N, -w, w, .018, 'pista', fecha=fecha)
    for a in (-w, w-.07): fita(C, N, a, a+.07, .024, 'linha', fecha=fecha)
    i = int(np.argmin(np.hypot(C[:, 0]-.9, C[:, 1]-(7.7 if PCV else 7.2)))); fita(np.roll(C, -i-16, 0), np.roll(N, -i-16, 0), -.02, .02, .023, 'linha', 0, len(C)-46); CAM.append((C, w+.02)); return C, N
def ciclovia(P, w=.95):
    C = curva(P, 360); N = normais(C); fita(C, N, -w, w, .018, 'ciclo')
    for a in (-w, w-.065): fita(C, N, a, a+.065, .024, 'linha')
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s = .2
    while s < L[-1]-.6: i, j = np.searchsorted(L, [s, s+.5]); fita(C, N, -.035, .035, .024, 'linha', i, j+1); s += 1.05
    CAM.append((C, w+.02)); return C, N
TR = []
def trilha(P, w=.62):
    C = curva(P, 260); N = normais(C); j = w + .05*np.sin(np.arange(len(C))*.35); V = np.concatenate([np.c_[C-N*j[:, None], np.full(len(C), .012+.006*len(TR))], np.c_[C+N*j[:, None], np.full(len(C), .012+.006*len(TR))]]); k = len(C); obj('tr', V, [(i, i+1, k+i+1, k+i) for i in range(k-1)], 'areia')
    TR.append((C, N, w))
    CAM.append((C, w+.05)); return C, N
def margens():
    for q, (C, N, w) in enumerate(TR):
        k = len(C); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        for lado in (-1, 1):
            s = .05
            while s < L[-1]:
                i = min(np.searchsorted(L, s), k-1); r = random.uniform(.075, .125); p = C[i] + N[i]*lado*(w+.06); s += r*1.75
                if all(j == q or dist(p[None], D)[0] > v for j, (D, _, v) in enumerate(TR)): pedra(p[0], p[1], r)
def esfera(n=10, k=14):
    V = [(math.sin(math.pi*i/n)*math.cos(2*math.pi*j/k), math.sin(math.pi*i/n)*math.sin(2*math.pi*j/k), math.cos(math.pi*i/n)) for i in range(n+1) for j in range(k)]
    return np.array(V), [(i*k+j, (i+1)*k+j, (i+1)*k+(j+1) % k, i*k+(j+1) % k) for i in range(n) for j in range(k)]
EV, EF = esfera()
def pedra(x, y, r, z=0):
    f = 1 + .16*np.sin(EV@rng.normal(size=3)*3.1 + rng.uniform(0, 6)) + .1*np.sin(EV@rng.normal(size=3)*5); V = EV*f[:, None]*np.array([r*random.uniform(.95, 1.3), r, r*.72]); o = obj('pd', V, EF, 'pedra', suave=True); o.location = (x, y, z+r*.25); o.rotation_euler = (0, 0, random.uniform(0, 6)); return o

# ---------- pecas ----------
LUZES = []
def balizador(x, y, h=1.0):
    caixa(x, y, h*.42, .1, .1, h*.84, 'preto'); caixa(x, y, h*.9, .085, .085, .13, 'luz', bev=.004); caixa(x, y, h*.985, .13, .13, .035, 'preto'); LUZES.append((x, y, h*.9, 9))
def bancoJ(x, y, rz=0):
    c, s = math.cos(rz), math.sin(rz); P = lambda a, b: (x+a*c-b*s, y+a*s+b*c)
    for b, z in ((-.16, .44), (0, .44), (.16, .44)): q = P(0, b); caixa(q[0], q[1], z, 1.5, .14, .045, 'banco', rz)
    for z in (.64, .83): q = P(0, .25); caixa(q[0], q[1], z, 1.5, .04, .14, 'banco', rz)
    for a in (-.58, .58):
        q = P(a, 0); caixa(q[0], q[1], .21, .09, .42, .42, 'preto', rz); q = P(a, .28); caixa(q[0], q[1], .55, .08, .05, .75, 'preto', rz)
def anilha(x, y, z, R, e, mat='preto'): tubo((x-e/2, y, z), (x+e/2, y, z), R, mat, 30)
def barra(x, y, z, L=2.0, A=((.225, .05), (.2, .045), (.15, .04))):
    tubo((x-L/2, y, z), (x+L/2, y, z), .016, 'aco')
    for s in (-1, 1):
        p = x + s*(L/2-.34)
        for R, e in A: anilha(p, y, z, R, e); anilha(p+s*e*.5, y, z, R*.42, .012, 'ouro'); p += s*(e+.008)
def galpao(x0, y0, w=5.7, d=3.3, zd=.3, gira=0):
    antes = set(bpy.data.objects); nl = len(LUZES); _galpao(x0, y0, w, d, zd); cx, cy = x0+w/2, y0+d/2; e = bpy.data.objects.new('eixo', None); COL.objects.link(e); e.location = (cx, cy, 0); bpy.context.view_layer.update()
    for o in set(bpy.data.objects)-antes-{e}: o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    e.rotation_euler = (0, 0, gira); c, s = math.cos(gira), math.sin(gira); g = lambda x, y: (cx+(x-cx)*c-(y-cy)*s, cy+(x-cx)*s+(y-cy)*c)
    for k in range(nl, len(LUZES)): x, y, z, f = LUZES[k]; LUZES[k] = (*g(x, y), z, f)
    VAZIO.append((cx, cy, w/2+.06, d/2+.05, c, s)); VAZIO.append((*g(cx, y0-.3), .85, .38, c, s))
VAZIO = []
def _galpao(x0, y0, w, d, zd):
    n = 15
    for i in range(n): b = d/n; caixa(x0+w/2, y0+b*(i+.5), zd-.03, w, b-.012, .06, 'deck')
    caixa(x0+w/2, y0+.03, zd/2-.02, w, .07, zd-.05, 'ripa'); caixa(x0+.03, y0+d/2, zd/2-.02, .07, d, zd-.05, 'ripa'); caixa(x0+w-.03, y0+d/2, zd/2-.02, .07, d, zd-.05, 'ripa')
    for k, (yy, zz) in enumerate(((-.17, .2), (-.45, .1))): caixa(x0+w*.5, y0+yy, zz, 1.5, .3, .05, 'deck'); caixa(x0+w*.5, y0+yy-.12, zz/2, 1.5, .04, zz, 'ripa')
    hf, ht = 2.62, 2.3; X = (.14, w/2, w-.14)
    for x in X:
        if x != w/2: caixa(x0+x, y0+.14, zd+hf/2, .14, .14, hf, 'poste')
        caixa(x0+x, y0+d-.14, zd+ht/2, .14, .14, ht, 'poste')
    zf, zt = zd+hf, zd+ht; inc = math.atan2(zt-zf, d-.28); caixa(x0+w/2, y0+.14, zf+.08, w+.5, .12, .18, 'viga'); caixa(x0+w/2, y0+d-.14, zt+.08, w+.5, .12, .18, 'viga')
    zm = lambda y: zf + (zt-zf)*(y-.14)/(d-.28); L = (d+1.0)/math.cos(inc)
    for i in range(8): x = -.18 + (w+.36)*i/7; caixa(x0+x, y0+d/2, zm(d/2)+.25, .075, L, .15, 'viga', rx=inc)
    for i in range(22): x = -.3 + (w+.6)*(i+.5)/22; caixa(x0+x, y0+d/2, zm(d/2)+.345, (w+.6)/22-.006, L, .03, 'forro', rx=inc, bev=.003)
    for i in range(24): x = -.34 + (w+.68)*(i+.5)/24; caixa(x0+x, y0+d/2, zm(d/2)+.385, (w+.68)/24-.012, L+.08, .045, 'telha', rx=inc, bev=.008)
    caixa(x0+w/2, y0+d/2-L/2*math.cos(inc)-.03, zm(d/2)+.345-L/2*math.sin(inc), w+.7, .035, .17, 'telha');
    for s in (-.34, w+.34): caixa(x0+s, y0+d/2, zm(d/2)+.345, .035, L+.06, .16, 'telha', rx=inc)
    # painel de ripas ao fundo, guarda-corpo
    for i in range(15): caixa(x0+w*.69, y0+d-.16, zd+.18+i*.135, 1.55, .035, .085, 'ripa')
    for s in (-.78, .78): caixa(x0+w*.69+s, y0+d-.14, zd+1.1, .08, .09, 2.2, 'poste')
    for z in (.45, .85): tubo((x0+.14, y0+d-.14, zd+z), (x0+w*.69-.8, y0+d-.14, zd+z), .018, 'aco'); tubo((x0+.14, y0+.14, zd+z), (x0+.14, y0+d-.14, zd+z), .018, 'aco')
    # gaiola de agachamento com barra e banco
    gx, gy = x0+1.35, y0+1.9
    for a in (-.52, .52):
        for b in (-.42, .42): caixa(gx+a, gy+b, zd+1.02, .07, .07, 2.04, 'amarelo')
        caixa(gx+a, gy, zd+.05, .07, 1.05, .07, 'amarelo'); caixa(gx+a, gy, zd+.75, .05, .84, .05, 'amarelo')
    for b in (-.42, .42): caixa(gx, gy+b, zd+2.02, 1.1, .07, .07, 'amarelo')
    tubo((gx-.52, gy-.42, zd+1.92), (gx+.52, gy-.42, zd+1.92), .018, 'aco'); barra(gx, gy-.5, zd+1.36, 1.9)
    caixa(gx, gy-.25, zd+.44, .3, 1.05, .08, 'assento'); caixa(gx, gy-.6, zd+.2, .07, .07, .4, 'aco'); caixa(gx, gy+.1, zd+.2, .07, .07, .4, 'aco'); caixa(gx, gy-.6, zd+.03, .46, .07, .05, 'aco'); caixa(gx, gy+.1, zd+.03, .46, .07, .05, 'aco')
    for k in range(3): kx, ky, r = x0+2.35+k*.3, y0+1.75, .085+.008*k; o = obj('kb', EV*r, EF, 'preto', suave=True); o.location = (kx, ky, zd+r); rosca((kx, ky, zd+r*2.15), .05, .014, 'preto')
    # halteres
    rx, ry = x0+w*.69, y0+2.72
    for a in (-.7, .7): caixa(rx+a, ry, zd+.45, .05, .34, .9, 'amarelo')
    for z in (.3, .56, .82):
        caixa(rx, ry, zd+z, 1.42, .2, .035, 'amarelo', rx=.35)
        for i in range(7):
            hx = rx-.58+i*.193; r = .05+.004*i
            for b in (-.085, .085): tubo((hx, ry+b-.03, zd+z+.075-b*.3), (hx, ry+b+.03, zd+z+.075-b*.3), r, 'preto', 8)
            tubo((hx, ry-.08, zd+z+.075), (hx, ry+.08, zd+z+.075), .013, 'aco', 8)
    # tatame e barra no chao
    caixa(x0+w*.69, y0+1.35, zd+.012, 2.3, 1.15, .025, 'borracha'); barra(x0+w*.69, y0+1.25, zd+.25, 2.0)
    for x in (w*.2, w*.5, w*.8):
        z = zm(1.5)+.2; tubo((x0+x, y0+1.4, z), (x0+x, y0+1.4, z-.42), .006, 'preto', 6); tubo((x0+x, y0+1.4, z-.58), (x0+x, y0+1.4, z-.42), .15, 'anil', 20, .03); o = obj('lp', EV*.05, EF, 'luz', suave=True); o.location = (x0+x, y0+1.4, z-.58); LUZES.append((x0+x, y0+1.4, z-.66, 34))
def bicicleta(x, y, rz, cor):
    c, s = math.cos(rz), math.sin(rz); P = lambda a, z, b=0: (x+a*c-b*s, y+a*s+b*c, z); R = .335
    for a in (-.51, .51):
        rosca(P(a, R), R, .019, 'pneu', rz=rz); rosca(P(a, R), R-.03, .009, 'aco', rz=rz)
        for k in range(14): t = k*math.pi/7; tubo(P(a, R), P(a+math.cos(t)*(R-.03), R+math.sin(t)*(R-.03)), .0022, 'aco', 5)
        tubo(P(a, R, -.045), P(a, R, .045), .02, 'aco', 10)
    bb, st, hd, hb = (-.06, .3), (-.2, .8), (.34, .84), (.37, .7)
    T = lambda p, q, r=.017, m=cor: tubo(P(*p), P(*q), r, m, 10)
    T(bb, st); T(bb, hb, .02); T((-.17, .74), hd); T((-.51, R), bb, .012); T((-.51, R), (-.18, .73), .011); T(hb, hd, .021); T(hb, (.51, R), .014); T(st, (-.235, .93), .012, 'aco'); T(hd, (.33, .97), .013, 'aco')
    caixa(*P(-.245, .95), .25, .12, .045, 'couro', rz, bev=.02); tubo(P(.38, .98, -.23), P(.38, .98, .23), .013, 'preto', 10)
    for b in (-.23, .23): tubo(P(.38, .98, b), P(.3, .97, b*1.02), .016, 'preto', 10)
    tubo(P(-.06, .3, -.05), P(-.06, .3, .05), .085, 'aco', 20); tubo(P(-.06, .3, .06), P(.06, .19, .06), .01, 'aco', 8); tubo(P(-.06, .3, -.06), P(-.18, .41, -.06), .01, 'aco', 8)
def simbolo(x, y, rz, e=1.0):
    antes = set(bpy.data.objects); bicicleta(0, 0, 0, 'linha'); ex = bpy.data.objects.new('s', None); COL.objects.link(ex)
    for o in set(bpy.data.objects)-antes-{ex}:
        o.data.materials.clear(); o.data.materials.append(M['linha']); o.parent = ex
    e2 = bpy.data.objects.new('s2', None); COL.objects.link(e2); ex.parent = e2; ex.rotation_euler = (-math.pi/2, 0, 0); ex.scale = (e, .02, e*1.5); e2.location = (x, y, .03); e2.rotation_euler = (0, 0, rz)
def paraciclo(x, y, rz=0):
    for k in range(3):
        a = (k-1)*.75; c, s = math.cos(rz), math.sin(rz); px, py = x+a*c, y+a*s; W = .24
        q = [(px+math.cos(t)*0 - s*W*math.cos(t), py + c*W*math.cos(t), .62+.2*math.sin(t)) for t in np.linspace(0, math.pi, 12)]; q = [(q[0][0], q[0][1], 0)] + q + [(q[-1][0], q[-1][1], 0)]
        for u, v in zip(q, q[1:]): tubo(u, v, .024, 'aco', 10)
def placa(x, y):
    tubo((x, y, 0), (x, y, 1.95), .045, 'poste', 12)
    for z, s, g in ((1.75, 1, .05), (1.45, -1, -.08), (1.15, 1, .1)): caixa(x+s*.28, y-.06, z, .85, .035, .19, 'banco', rz=g)
def arbusto(x, y, r, flor=True):
    n = int(1500*r/.35); d = rng.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 2] = np.abs(d[:, 2])*.9; k = r*rng.uniform(.62, 1.05, n)[:, None]; c = d*k*np.array([1.25, .9, .85]); t = rng.normal(size=(n, 3)); t -= (t*d).sum(1)[:, None]*d*.5; t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(d, t); b /= np.linalg.norm(b, axis=1)[:, None]+1e-6; e = rng.uniform(.022, .04, n)[:, None]
    V = np.stack([c-t*e, c-b*e*.55, c+t*e, c+b*e*.55], 1).reshape(-1, 3); cor = np.array(srgb('#3f6e26'))*rng.uniform(.55, 1.35, n)[:, None]; cor[:, 3] = 1
    if flor: q = rng.random(n) < .012; cor[q] = srgb('#c0392b')
    o = obj('ab', V, np.arange(4*n).reshape(-1, 4), 'folha', np.repeat(cor, 4, 0)); o.location = (x, y, .02)
def sebe(Y, x0=-20 if PCV else -9, x1=18 if PCV else 9, pula=()):
    x = x0
    while x < x1:
        r = random.uniform(.24, .4)
        if not any(a < x < b for a, b in pula):
            if random.random() < .74: arbusto(x, Y+random.uniform(-.2, .25), r)
            else: pedra(x, Y-.05, r*.62)
        x += r*1.5
def grama(fundo, tira=(), dens=1500, x1=19.5 if PCV else 9.5, y1=17.6):
    L = [];
    for a, b, k in ((4.3, 7, 1.35), (7, 10, 1), (10, 13, .72), (13, y1, .5)): n = int(dens*k*(b-a)*2*min(x1, b*(1.13 if PCV else .62)+.6)); w = min(x1, b*(1.13 if PCV else .62)+.6); L.append(np.c_[rng.uniform(-w, w, n), rng.uniform(a, b, n)])
    P = np.concatenate(L); P = P[P[:, 1] < fundo(P[:, 0])]
    for C, w in CAM: P = P[dist(P, C) > w+.035]
    for cx, cy, a, b, c, s in VAZIO: u, v = P[:, 0]-cx, P[:, 1]-cy; P = P[~((abs(u*c+v*s) < a) & (abs(-u*s+v*c) < b))]
    n = len(P); h = rng.uniform(.06, .135, n)*(1+.35*np.sin(P[:, 0]*1.3)*np.cos(P[:, 1]*1.7)); w = rng.uniform(.006, .011, n)*(1+P[:, 1]*.055); t = rng.uniform(0, 2*np.pi, n); i = rng.uniform(.1, .75, n)*h; g = rng.uniform(0, 2*np.pi, n)
    dx, dy = np.cos(t)*w, np.sin(t)*w; lx, ly = np.cos(g)*i, np.sin(g)*i; o = np.zeros(n)
    V = np.stack([np.c_[P[:, 0]-dx, P[:, 1]-dy, o], np.c_[P[:, 0]+dx, P[:, 1]+dy, o], np.c_[P[:, 0]+dx*.7+lx*.4, P[:, 1]+dy*.7+ly*.4, h*.6], np.c_[P[:, 0]-dx*.7+lx*.4, P[:, 1]-dy*.7+ly*.4, h*.6], np.c_[P[:, 0]+lx, P[:, 1]+ly, h]], 1).reshape(-1, 3)
    b = np.arange(n)[:, None]*5; T = np.concatenate([b+[0, 1, 2], b+[0, 2, 3], b+[3, 2, 4]]); m = rng.random(n)[:, None]; c = np.array(srgb('#8fa02a'))*(1-m) + np.array(srgb('#b9b23a'))*m; c = c*rng.uniform(.7, 1.25, n)[:, None]; q = rng.random(n) < .05; c[q] = np.array(srgb('#b9a75a'))
    cor = np.repeat(c, 5, 0); cor[0::5] *= .45; cor[1::5] *= .45; cor[2::5] *= .85; cor[3::5] *= .85; cor[:, 3] = 1; obj('gr', V, T, 'grama', cor); pass
    X = np.linspace(-x1, x1, 90); obj('ch', np.concatenate([np.c_[X, np.full(90, 3.2), np.zeros(90)], np.c_[X, fundo(X), np.zeros(90)]]), [(k, k+1, 91+k, 90+k) for k in range(89)], 'terra')

# ---------- as cenas ----------
MARCA = {}
fundo = lambda x: 16.9 + .22*np.sin(x*.9) + .12*np.sin(x*2.3+1)
T = []
def numero(C, N, x, y, w, antes=.95, depois=.95):   # quatro cantos do chao para o numero: longe-esq, longe-dir, perto-dir, perto-esq
    i = int(np.argmin(np.hypot(C[:, 0]-x, C[:, 1]-y))); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    j, k = np.searchsorted(L, [L[i]-antes, L[i]+depois]); q = [C[j]+N[j]*w, C[j]-N[j]*w, C[k]+N[k]*w, C[k]-N[k]*w]; q.sort(key=lambda p: p[0]/p[1]); e, d = sorted(q[:2], key=lambda p: -p[1]), sorted(q[2:], key=lambda p: -p[1])
    return [tuple(map(float, p)) for p in (e[0], d[0], d[1], e[1])], i, j, k
def corrida(P, x, y, w=.95):
    C = curva(P, 420); N = normais(C); fita(C, N, -w, w, .018, 'pista')
    for a in (-w, w-.065): fita(C, N, a, a+.065, .024, 'linha')
    q, i, j, k = numero(C, N, x, y, w*.72); MARCA['run'] = q
    for a, b in ((0, max(j-3, 2)), (k+4, len(C))): fita(C, N, -.02, .02, .023, 'linha', a, b)
    CAM.append((C, w+.02)); return C, N
def bike(P, x, y, w=.8):
    C = curva(P, 420); N = normais(C); fita(C, N, -w, w, .018, 'ciclo')
    for a in (-w, w-.06): fita(C, N, a, a+.06, .024, 'linha')
    q, i0, j0, k0 = numero(C, N, x, y, w*.72); MARCA['bike'] = q
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s = .2
    while s < L[-1]-.6:
        i, j = np.searchsorted(L, [s, s+.5]); s += 1.05
        if j < j0-2 or i > k0+2: fita(C, N, -.033, .033, .024, 'linha', i, j+1)
    CAM.append((C, w+.02)); return C, N
# O mesmo parque, visto de tres lugares: a pista (corrida e caminhada) e a ciclovia correm lado a lado, com grama no meio. Nenhuma das duas some.
if CENA == 'parque':           # galpao ao fundo; pista perto dele, ciclovia por fora
    corrida([(21, 11.6), (13, 10.6), (7.5, 9.75), (4, 9.3), (1, 9.15), (-1.3, 9.6), (-2.75, 11.0), (-3.7, 12.9), (-6.0, 14.6), (-10, 15.4), (-20, 15.7)], 1.15, 9.15)
    bike([(21, 9.1), (13, 8.3), (7.5, 7.6), (3.4, 7.15), (.2, 7.15), (-2.5, 7.85), (-4.35, 9.5), (-5.6, 11.4), (-7.8, 12.8), (-11, 13.4), (-20, 13.7)], .9, 7.1)
    galpao(-1.15, 11.75, 5.4, gira=.16); paraciclo(4.0, 10.95, .12); bicicleta(3.55, 10.7, .1, 'amarelo'); bicicleta(4.3, 11.2, .16, 'azulb')
    balizador(-1.95, 8.45, .85); balizador(2.2, 8.2, .85); balizador(-4.75, 12.05, .85); balizador(-1.75, 11.9, .85); simbolo(-3.35, 8.45, -.72, .5); sebe(16.6)
elif CENA == 'parquepista':    # a pista em primeiro plano; a ciclovia passa logo atras
    corrida([(-13, 4.3), (-7, 4.4), (-3.7, 5.1), (-1.7, 6.5), (.7, 8.05), (3.5, 9.7), (6.8, 11.1), (11, 12), (20, 12.6)], -.05, 7.55, 1.1)
    bike([(-21, 8.3), (-12, 8.1), (-7.4, 8.2), (-4.6, 8.8), (-2.1, 10.0), (.5, 11.5), (3.4, 13.1), (7, 14.4), (12, 15), (20, 15.3)], 1.9, 12.3)
    bancoJ(-3.4, 12.9, .2); balizador(-3.1, 7.55, .9); balizador(-.15, 9.15, .9); balizador(3.3, 11.3, .9); balizador(1.9, 7.35, .9); simbolo(-1.35, 10.45, .5, .62); paraciclo(-.9, 13.9, .05); bicicleta(-1.3, 13.65, .03, 'amarelo'); bicicleta(-.55, 14.1, .07, 'azulb'); sebe(16.6)
elif CENA == 'parqueciclo':    # a ciclovia em primeiro plano; a pista passa logo atras
    bike([(13, 4.2), (7, 4.35), (3.8, 5.1), (1.7, 6.5), (-.8, 7.95), (-3.5, 9.6), (-6.6, 10.9), (-11, 11.8), (-20, 12.3)], .1, 7.45, .95)
    corrida([(21, 8.2), (12, 8.0), (7.4, 8.2), (4.6, 8.9), (2.1, 10.1), (-.5, 11.6), (-3.4, 13.2), (-7, 14.5), (-12, 15.1), (-20, 15.4)], 3.3, 9.5, .95)
    paraciclo(2.9, 12.6, -.1); bicicleta(2.45, 12.35, -.12, 'amarelo'); bicicleta(3.25, 12.85, -.06, 'azulb'); bancoJ(.1, 14.4, -.1)
    balizador(3.0, 7.6, .9); balizador(.1, 9.25, .9); balizador(-3.2, 11.4, .9); balizador(-2.9, 8.15, .9); simbolo(-2.35, 8.95, -.5, .6); sebe(16.6)
grama(fundo, T)

# ---------- luz por clima ----------
def sol(az, el, f, cor, ang=1.2):
    d = bpy.data.lights.new('sol', 'SUN'); d.energy = f; d.color = srgb(cor)[:3]; d.angle = math.radians(ang); o = bpy.data.objects.new('sol', d); COL.objects.link(o)
    v = Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el)))); o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground')
def ceu(cor, f): bg.inputs[0].default_value = srgb(cor); bg.inputs[1].default_value = f
K = { 'dia':(lambda: (sol(215, 46, 3.6, '#fff3df'), ceu('#a9cbe6', .85)), 0), 'amanhecer':(lambda: (sol(238, 17, 3.0, '#ffd2a6', 2), ceu('#b9bfd0', .75)), 0), 'tarde':(lambda: (sol(242, 14, 3.1, '#ffc592', 2), ceu('#a8abc8', .74)), 2),
  'noite':(lambda: (sol(205, 50, .17, '#a9c6ea', 3), ceu('#4f6a92', .2)), 1), 'chuva':(lambda: ceu('#a8b2ba', .95), 2), 'neblina':(lambda: (sol(215, 46, .5, '#ffffff', 30), ceu('#cdd5d8', 1.15)), 0) }[CLIMA]
K[0]()
if K[1]:
    f = 1 if K[1] == 1 else .22; M['luz'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = srgb('#ffd08a'); M['luz'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 9*f
    for x, y, z, e in LUZES:
        d = bpy.data.lights.new('l', 'POINT'); d.energy = e*f*(1.5 if e > 20 else 1); d.color = srgb('#ffc27a')[:3]; d.shadow_soft_size = .08; o = bpy.data.objects.new('l', d); o.location = (x, y-(.09 if e < 20 else 0), z+(.05 if e < 20 else -.06)); COL.objects.link(o)
if CLIMA == 'chuva':   # molhado
    for n in ('pista', 'ciclo', 'deck', 'pedra', 'telha', 'areia'): M[n].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .28

# ---------- camera ----------
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); COL.objects.link(co); co.location = (0, 0, H); co.rotation_euler = (math.pi/2, 0, 0); c.sensor_width = 36; LG = 2200 if PCV else 1000; c.lens = 36*F/LG; c.sensor_fit = 'HORIZONTAL'; c.shift_y = -((708.5 if PCV else 830)-HZ)/LG; c.shift_x = (LG/2-XC)/LG; S.camera = co
R = S.render; R.engine = 'CYCLES'; R.resolution_x, R.resolution_y = (1760, 530) if PCV else (1080, 799); R.resolution_percentage = int(100*ESC); R.film_transparent = True; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.filepath = SAIDA
S.cycles.device = 'CPU'; S.cycles.samples = AM; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 3; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'
pj = lambda X, Y, Z=.02: [round(XC+F*X/Y, 1), round(HZ+F*(H-Z)/Y, 1)]
import json; print('MARCA', json.dumps(dict(run=[pj(*p) for p in MARCA['run']], bike=[pj(*p) for p in MARCA['bike']], luzes=[pj(x, y, z) for x, y, z, e in LUZES if e < 20], lamp=[pj(x, y, z) for x, y, z, e in LUZES if e > 20])))
bpy.ops.render.render(write_still=True)
