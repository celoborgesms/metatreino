#!/usr/bin/env python3
"""RC 17 — gera fonte/app-plus/91-rc17-taco-dados.js a partir da TACO 4ª edição.

Fonte dos números: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada,
NEPA/UNICAMP, 2011. Os CSV em fonte/dados/taco/ vêm do projeto taco-api (Raul de Melo, licença MIT),
que transcreveu a planilha oficial. Valores por 100 g de parte comestível. "NA" e "Tr" (traços) viram 0.

Uso:  python3 fonte/dados/gera-taco.py          (rode de dentro da pasta do projeto)
Depois: python3 fonte/montar.py
"""
import csv, json, os, re, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(AQUI, 'taco')
SAIDA = os.path.join(AQUI, '..', 'app-plus', '91-rc17-taco-dados.js')

def num(v):
    v = (v or '').strip()
    try: return float(v)
    except ValueError: return 0.0   # NA, Tr, vazio

foods = {r['id']: r for r in csv.DictReader(open(os.path.join(DADOS, 'food.csv'), encoding='utf-8'))}
nutr = {r['foodId']: r for r in csv.DictReader(open(os.path.join(DADOS, 'nutrients.csv'), encoding='utf-8'))}

def valores(tid):
    n = nutr[str(tid)]
    return [round(num(n['kcal'])), round(num(n['protein']), 1), round(num(n['carbohydrates']), 1),
            round(num(n['lipids']), 1), round(num(n['dietaryFiber']), 1)]

def nome_taco(tid): return re.sub(r'\s+', ' ', foods[str(tid)]['name']).strip()

# ---------------------------------------------------------------------------------------------
# alimentos do app (ids que os cardápios já usam) → TACO.  e = estado; d = derivado; r = rótulo
#  t: id TACO direto · cru+rend: valor do CRU dividido pelo rendimento de cozimento do app (NUTRI_CRU)
#  media: média simples de itens TACO (misturas) · rot: não existe na TACO → valor típico de rótulo
# ---------------------------------------------------------------------------------------------
MAPA = {
 'pao':{'t':53,'e':'pronto'}, 'paoint':{'t':52,'e':'pronto'}, 'paodq':{'t':140,'e':'assado'}, 'ovo':{'t':488,'e':'cozido'},
 'aveia':{'t':7,'e':'cru'}, 'leite':{'t':457,'e':'pronto'}, 'iogurte':{'t':448,'e':'pronto'}, 'minas':{'t':461,'e':'pronto'},
 'ricota':{'t':469,'e':'pronto'}, 'mucarela':{'t':463,'e':'pronto'}, 'banana':{'t':182,'e':'cru'}, 'maca':{'t':222,'e':'cru'},
 'laranja':{'t':214,'e':'cru'}, 'mamao':{'t':226,'e':'cru'}, 'abacaxi':{'t':164,'e':'cru'}, 'morango':{'t':239,'e':'cru'},
 'abacate':{'t':163,'e':'cru'}, 'cuscuz':{'t':533,'e':'cozido'}, 'arroz':{'t':3,'e':'cozido'}, 'feijao':{'t':561,'e':'cozido'},
 'frango':{'t':410,'e':'grelhado'}, 'sobrecoxa':{'t':413,'e':'assado'}, 'patinho':{'t':377,'e':'grelhado'},
 'peixe':{'t':301,'e':'assado','nome':'Peixe branco assado (merluza)'},
 'batata':{'t':88,'e':'cozido'}, 'mandioca':{'t':129,'e':'cozido'},
 'macarrao':{'cru':40,'rend':2.2,'e':'cozido'}, 'lentilha':{'t':577,'e':'cozido'}, 'grao':{'cru':575,'rend':2.5,'e':'cozido'},
 'tofu':{'t':584,'e':'pronto'}, 'legumes':{'media':[109,70,112,100],'e':'cozido'}, 'salada':{'media':[78,157],'e':'cru'},
 'azeite':{'t':260,'e':'pronto'}, 'mel':{'t':507,'e':'pronto'}, 'amendoim':{'t':558,'e':'torrado'}, 'castanha':{'t':589,'e':'cru'},
 'figado':{'t':356,'e':'grelhado'}, 'acem':{'t':326,'e':'cozido'}, 'sardinha':{'t':319,'e':'pronto'}, 'oleo':{'t':272,'e':'pronto'},
 'batataing':{'t':91,'e':'cozido'}, 'milho':{'t':45,'e':'pronto'}, 'tomate':{'t':157,'e':'cru'}, 'melancia':{'t':235,'e':'cru'},
 'uva':{'t':256,'e':'cru'}, 'pera':{'t':242,'e':'cru'}, 'manteiga':{'t':261,'e':'pronto'}, 'requeijao':{'t':468,'e':'pronto'},
 'queijoprato':{'t':467,'e':'pronto'}, 'presunto':{'t':439,'e':'pronto'}, 'leiteint':{'t':458,'e':'pronto'}, 'arrozint':{'t':1,'e':'cozido'},
 'feijaopreto':{'t':567,'e':'cozido'}, 'abobora':{'t':64,'e':'cozido'}, 'mandioquinha':{'t':86,'e':'cozido'}, 'brocolis':{'t':100,'e':'cozido'},
 'cenoura':{'t':109,'e':'cozido'}, 'lombo':{'t':432,'e':'assado'}, 'goiaba':{'t':200,'e':'cru'}, 'manga':{'t':229,'e':'cru'},
 'tangerina':{'t':251,'e':'cru'},
 # partes 55, 66 e 67
 'ovocozido':{'t':488,'e':'cozido'}, 'ovofrito':{'t':490,'e':'frito'}, 'clara':{'t':486,'e':'cozido'}, 'codorna':{'t':485,'e':'cru'},
 'carnepanela':{'t':371,'e':'cozido'}, 'picanha':{'t':381,'e':'grelhado'}, 'costela':{'t':347,'e':'assado'}, 'carneseca':{'t':384,'e':'cozido'},
 'hamburgcasa':{'t':417,'e':'grelhado'}, 'frangoempan':{'t':401,'e':'frito'}, 'strogonoff':{'t':538,'e':'pronto'}, 'linguica':{'t':423,'e':'grelhado'},
 'feijoada':{'t':540,'e':'pronto'}, 'peixefrito':{'t':308,'e':'frito'}, 'salmao':{'t':317,'e':'grelhado'}, 'camarao':{'t':284,'e':'cozido'},
 'farofa':{'t':131,'e':'pronto'}, 'farinha':{'t':122,'e':'torrado'}, 'polenta':{'t':62,'e':'cozido'}, 'mandiocafrita':{'t':132,'e':'frito'},
 'maionese':{'t':545,'e':'pronto'}, 'docedeleite':{'t':501,'e':'pronto'}, 'goiabada':{'t':198,'e':'pronto'}, 'acucar':{'t':494,'e':'pronto'},
 'sucolaranja':{'t':215,'e':'pronto'}, 'cafe':{'t':471,'e':'pronto'}, 'aguacoco':{'t':478,'e':'pronto'}, 'caldocana':{'t':473,'e':'pronto'},
 'cha':{'t':477,'e':'pronto'}, 'isotonico':{'t':470,'e':'pronto'}, 'refri':{'t':480,'e':'pronto'}, 'cerveja':{'t':474,'e':'pronto'},
 'destilado':{'t':472,'e':'pronto'}, 'chocolate':{'t':495,'e':'pronto'}, 'biscoito':{'t':9,'e':'pronto'}, 'coxinha':{'t':386,'e':'frito'},
 'pastel':{'t':56,'e':'frito'}, 'empada':{'t':389,'e':'assado'}, 'mortadela':{'t':424,'e':'pronto'}, 'linhaca':{'t':594,'e':'cru'},
 'kiwi':{'t':207,'e':'cru'}, 'ameixa':{'t':172,'e':'cru'}, 'melao':{'t':236,'e':'cru'}, 'berinjela':{'t':95,'e':'cozido'},
 'espinafre':{'t':120,'e':'refogado'}, 'couve':{'t':116,'e':'refogado'}, 'beterraba':{'t':97,'e':'cozido'}, 'pepino':{'t':142,'e':'cru'},
 'chuchu':{'t':112,'e':'cozido'}, 'repolho':{'t':149,'e':'cru'}, 'abobrinha':{'t':70,'e':'cozido'}, 'leitecondensado':{'t':453,'e':'pronto'},
 'pacoca':{'t':579,'e':'pronto'}, 'achocpo':{'t':491,'e':'pronto'}, 'leitefermentado':{'t':460,'e':'pronto'}, 'frangoassado':{'t':403,'e':'assado'},
}

# ---------------------------------------------------------------------------------------------
# 20 categorias do app
# ---------------------------------------------------------------------------------------------
CATS = [
 ('cereais','🌾 Arroz, cereais e farinhas'), ('paes','🍞 Pães, massas e biscoitos'), ('tuberculos','🥔 Tubérculos e raízes'),
 ('leguminosas','🫘 Feijões e leguminosas'), ('bovina','🥩 Carne bovina'), ('aves','🍗 Frango e aves'),
 ('suina','🥓 Carne suína e embutidos'), ('peixes','🐟 Peixes e frutos do mar'), ('ovos','🥚 Ovos'),
 ('laticinios','🥛 Leite e derivados'), ('folhas','🥬 Verduras e folhas'), ('legumes','🥕 Legumes'), ('frutas','🍌 Frutas'),
 ('oleaginosas','🥜 Castanhas e sementes'), ('gorduras','🫒 Óleos e gorduras'), ('bebidas','🥤 Bebidas'),
 ('doces','🍫 Doces e açúcares'), ('pratos','🍲 Pratos e preparações'), ('fora','🍕 Lanches e fora da rotina'),
 ('outros','🧂 Temperos, suplementos e outros'),
]
FOLHAS = ['alface','acelga','agriao','almeirao','catalonha','chicoria','couve, manteiga','espinafre','mostarda','rucula','serralha','taioba','caruru','alfavaca','manjericao','salsa','cebolinha','coentro']
TUBER = ['batata','mandioca','cara','inhame','fecula','polvilho','farinha, de mandioca','farinha, de puba','nhoque','mandioca, farofa','pao, de queijo']
def sem_acento(s):
    import unicodedata
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

def cat_taco(tid):
    f = foods[str(tid)]; c = int(f['categoryId']); n = sem_acento(f['name'])
    if c == 1:
        if re.match(r'(pao|biscoito|bolo|macarrao|lasanha|torrada|pastel)', n): return 'fora' if n.startswith('pastel') else ('doces' if n.startswith('bolo') else 'paes')
        if n.startswith('pipoca') or n.startswith('pamonha') or n.startswith('curau') or n.startswith('canjica'): return 'pratos' if not n.startswith('pipoca') else 'fora'
        return 'cereais'
    if c == 2:
        if any(n.startswith(t) for t in TUBER): return 'tuberculos'
        if any(n.startswith(t) for t in FOLHAS): return 'folhas'
        if n.startswith('biscoito'): return 'fora'
        if n.startswith('alho,') or n.startswith('cebola'): return 'outros'
        return 'legumes'
    if c == 3:
        if 'doce' in n or 'calda' in n or 'goiabada' in n: return 'doces'
        if 'suco' in n: return 'bebidas'
        return 'frutas'
    if c == 4: return 'gorduras'
    if c == 5: return 'peixes'
    if c == 6:
        if n.startswith('frango') or n.startswith('peru') or 'frango' in n: return 'fora' if re.match(r'(coxinha|empada)', n) else 'aves'
        if re.match(r'(porco|presunto|apresuntado|mortadela|salame|toucinho|linguica)', n): return 'suina'
        if re.match(r'(caldo)', n): return 'outros'
        if re.match(r'(croquete|quibe)', n): return 'fora'
        return 'bovina'
    if c == 7: return 'laticinios'
    if c == 8: return 'bebidas'
    if c == 9: return 'ovos' if not n.startswith('omelete') else 'pratos'
    if c == 10:
        if n.startswith('achocolatado') or n.startswith('capuccino'): return 'bebidas'
        return 'doces'
    if c == 11: return 'bebidas' if n.startswith('cafe') else 'outros'
    if c == 12:
        if n.startswith('maionese') or n.startswith('chantilly'): return 'gorduras'
        if n.startswith('leite, de coco'): return 'outros'
        return 'outros'
    if c == 13:
        if n.startswith('acaraje') or n.startswith('bolinho'): return 'fora'
        return 'pratos'
    if c == 14:
        if re.match(r'(amendoim|pacoca|pe-de-moleque)', n): return 'oleaginosas' if n.startswith('amendoim') else 'doces'
        if n.startswith('soja, extrato'): return 'bebidas'
        return 'leguminosas'
    if c == 15: return 'oleaginosas'
    return 'outros'

def estado_taco(nome):
    n = sem_acento(nome)
    for chave, e in [('cozid','cozido'),('grelhad','grelhado'),('assad','assado'),('frit','frito'),('refogad','refogado'),
                     ('torrad','torrado'),('crua','cru'),('cru,','cru'),('cru ','cru')]:
        if chave in n + ' ': return e
    if n.endswith(', cru') or n.endswith(', crua'): return 'cru'
    return ''

# medidas caseiras (aproximadas; tabelas de medidas caseiras brasileiras). [gramas, nome da medida]
MED_ID = {   # por id TACO
 53:[50,'unid.'], 52:[25,'fatia'], 54:[50,'unid.'], 48:[25,'fatia'], 63:[10,'unid.'], 140:[20,'unid. pequena'],
 3:[25,'col. de sopa cheia'], 1:[25,'col. de sopa cheia'], 5:[25,'col. de sopa cheia'], 7:[15,'col. de sopa'], 533:[50,'pedaço'],
 561:[86,'concha média'], 567:[86,'concha média'], 563:[86,'concha média'], 565:[86,'concha média'], 569:[86,'concha média'],
 571:[86,'concha média'], 573:[86,'concha média'], 577:[86,'concha média'],
 488:[50,'unid.'], 489:[50,'unid.'], 490:[50,'unid.'], 486:[30,'clara'], 485:[10,'unid.'],
 182:[55,'unid. média'], 179:[86,'unid. média'], 178:[65,'unid. média'], 180:[40,'unid.'], 175:[100,'unid.'],
 222:[130,'unid. média'], 221:[130,'unid. média'], 214:[140,'unid. média'], 216:[140,'unid. média'], 208:[160,'unid. média'],
 251:[130,'unid. média'], 237:[110,'unid. média'], 238:[110,'unid. média'], 226:[155,'meia unid.'], 225:[170,'fatia média'],
 164:[75,'fatia média'], 235:[200,'fatia média'], 236:[90,'fatia média'], 239:[12,'unid.'], 256:[8,'uva'], 257:[8,'uva'],
 242:[130,'unid. média'], 243:[130,'unid. média'], 200:[170,'unid. média'], 197:[170,'unid. média'], 229:[140,'meia unid.'],
 228:[140,'meia unid.'], 231:[140,'meia unid.'], 207:[75,'unid.'], 172:[50,'unid.'], 244:[110,'unid.'], 163:[45,'col. de sopa'],
 186:[100,'unid.'], 194:[50,'unid.'], 203:[6,'unid.'], 220:[60,'unid.'], 232:[45,'unid. (polpa)'], 169:[12,'unid.'],
 157:[80,'unid. média'], 110:[60,'unid. média'], 109:[25,'col. de sopa'], 100:[30,'ramo pequeno'], 101:[30,'ramo pequeno'],
 107:[70,'unid. média'], 82:[4,'dente'], 142:[100,'unid. média'], 97:[25,'col. de sopa'], 98:[25,'col. de sopa'],
 88:[100,'pedaço médio'], 91:[90,'unid. pequena'], 129:[100,'pedaço médio'], 86:[90,'unid. média'], 64:[36,'col. de sopa cheia'],
 112:[25,'col. de sopa'], 70:[25,'col. de sopa'], 118:[25,'ramo'], 162:[25,'col. de sopa'],
 410:[100,'filé médio'], 409:[100,'filé médio'], 408:[100,'filé médio'], 413:[90,'unid. média'], 396:[100,'unid. média'],
 377:[100,'bife médio'], 376:[100,'bife médio'], 326:[25,'col. de sopa'], 327:[25,'col. de sopa'], 356:[100,'bife médio'],
 346:[100,'bife médio'], 358:[100,'bife médio'], 370:[100,'bife médio'], 432:[100,'fatia média'], 429:[100,'unid.'],
 301:[120,'filé médio'], 302:[120,'filé médio'], 307:[120,'filé médio'], 317:[120,'posta média'], 319:[25,'unid.'],
 277:[30,'col. de sopa'], 284:[10,'unid. grande'],
 458:[200,'copo (200 ml)'], 457:[200,'copo (200 ml)'], 454:[200,'copo (200 ml)'], 448:[170,'pote'], 449:[170,'pote'],
 461:[30,'fatia média'], 463:[20,'fatia'], 467:[20,'fatia'], 469:[30,'fatia média'], 468:[30,'col. de sopa'], 464:[10,'col. de sopa (ralado)'],
 447:[15,'col. de sopa'], 453:[20,'col. de sopa'],
 260:[8,'col. de sopa'], 272:[8,'col. de sopa'], 268:[8,'col. de sopa'], 269:[8,'col. de sopa'], 270:[8,'col. de sopa'],
 261:[10,'col. de chá cheia'], 262:[10,'col. de chá cheia'],
 471:[50,'xícara de café'], 477:[200,'xícara (200 ml)'], 475:[200,'xícara (200 ml)'], 476:[200,'copo (200 ml)'],
 478:[200,'copo (200 ml)'], 473:[300,'copo (300 ml)'], 474:[350,'lata (350 ml)'], 480:[350,'lata (350 ml)'], 481:[350,'lata (350 ml)'],
 215:[200,'copo (200 ml)'], 209:[200,'copo (200 ml)'], 217:[200,'copo (200 ml)'], 470:[500,'garrafa (500 ml)'],
 494:[5,'col. de chá'], 492:[5,'col. de chá'], 493:[5,'col. de chá'], 507:[20,'col. de sopa'], 501:[20,'col. de sopa'],
 198:[30,'fatia'], 495:[25,'barrinha'], 9:[15,'unid.'], 13:[7,'unid.'], 8:[5,'unid.'],
 558:[15,'col. de sopa'], 557:[15,'col. de sopa'], 589:[4,'unid.'], 588:[2.5,'unid.'], 597:[5,'metade'], 587:[1.2,'unid.'],
 594:[10,'col. de sopa'], 593:[10,'col. de sopa'], 122:[16,'col. de sopa'], 121:[16,'col. de sopa'], 131:[16,'col. de sopa'],
 124:[20,'col. de sopa'], 33:[15,'col. de sopa'], 43:[15,'col. de sopa'], 35:[15,'col. de sopa'],
 540:[225,'concha grande'], 538:[100,'concha média'], 537:[100,'concha média'], 386:[80,'unid. média'], 56:[60,'unid.'],
}
MED_CAT = {   # padrão da categoria quando o alimento não tem medida própria
 'cereais':[25,'col. de sopa'], 'leguminosas':[86,'concha média'], 'bovina':[100,'porção média'], 'aves':[100,'porção média'],
 'suina':[100,'porção média'], 'peixes':[120,'porção média'], 'laticinios':[30,'porção'], 'folhas':[40,'prato de sobremesa'],
 'legumes':[25,'col. de sopa'], 'frutas':[100,'porção'], 'oleaginosas':[15,'col. de sopa'], 'gorduras':[8,'col. de sopa'],
 'bebidas':[200,'copo (200 ml)'], 'doces':[20,'col. de sopa'], 'pratos':[100,'concha média'], 'tuberculos':[100,'pedaço médio'],
}

# ---------------------------------------------------------------------------------------------
taco = {}
for tid in sorted(foods, key=int):
    v = valores(tid); nome = nome_taco(tid)
    taco[int(tid)] = v + [cat_taco(tid)]

mapa_out, usados = {}, set()
for app_id, m in MAPA.items():
    if 't' in m:
        v = valores(m['t']); fonte = 'TACO: ' + nome_taco(m['t']); usados.add(m['t'])
    elif 'cru' in m:
        b = valores(m['cru']); r = m['rend']
        v = [round(b[0]/r)] + [round(x/r, 1) for x in b[1:]]
        fonte = f"TACO: {nome_taco(m['cru'])} ÷ {str(r).replace('.', ',')} (rendimento do cozimento)"
    else:
        vs = [valores(t) for t in m['media']]
        v = [round(sum(x[0] for x in vs)/len(vs))] + [round(sum(x[i] for x in vs)/len(vs), 1) for i in range(1, 5)]
        fonte = 'TACO, média de: ' + '; '.join(nome_taco(t) for t in m['media'])
    o = {'v': v, 'f': fonte, 'e': m.get('e', '')}
    if 't' in m: o['t'] = m['t']
    if 'nome' in m: o['n'] = m['nome']
    mapa_out[app_id] = o

linhas = []
for tid, v in taco.items():
    nome = nome_taco(tid)
    med = MED_ID.get(tid) or MED_CAT.get(v[5])
    linhas.append([tid, nome, v[0], v[1], v[2], v[3], v[4], v[5], estado_taco(nome), med[0] if med else 0, med[1] if med else ''])

js = []
js.append('// =====================================================================')
js.append('// 91. RC 17 — Base de alimentos TACO (ARQUIVO GERADO: não edite à mão)')
js.append('// =====================================================================')
js.append('// Gerado por fonte/dados/gera-taco.py a partir da TACO 4ª edição revisada e ampliada (NEPA/UNICAMP, 2011).')
js.append('// Transcrição em CSV: projeto taco-api (Raul de Melo, licença MIT). Valores por 100 g de parte comestível;')
js.append('// "NA" e "Tr" (traços) entram como 0. Cru e cozido são alimentos diferentes (cada um com o próprio número).')
js.append('// Linha: [id TACO, nome, kcal, proteína, carboidrato, gordura, fibra, categoria do app, estado, g da medida, medida]')
js.append('// Medidas caseiras: aproximadas (tabelas de medidas caseiras brasileiras); servem só para ajudar a visualizar.')
js.append('const NUTRI_TACO_VERSAO = "TACO 4ª ed. (NEPA/UNICAMP, 2011)";')
js.append('const NUTRI_CATS20 = ' + json.dumps(CATS, ensure_ascii=False) + ';')
js.append('const NUTRI_TACO_LINHAS = [')
for l in linhas: js.append(json.dumps(l, ensure_ascii=False) + ',')
js.append('];')
js.append('// alimentos que os cardápios do app já usavam → valor TACO (t = id TACO; f = fonte; e = estado; n = nome novo)')
js.append('const NUTRI_TACO_MAPA = ' + json.dumps(mapa_out, ensure_ascii=False, separators=(',', ':')) + ';')
js.append('const NUTRI_TACO_USADOS = ' + json.dumps(sorted(usados)) + ';')
open(SAIDA, 'w', encoding='utf-8').write('\n'.join(js) + '\n')
print('ok:', SAIDA, len(linhas), 'alimentos TACO,', len(mapa_out), 'mapeados')
