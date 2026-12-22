"""RC 36.17 — prepara exercicios/*.webp e o mapa nome do exercício → imagem, a partir da biblioteca RepDB (repdb.co).
Uso: python3 fonte/arte/exercicios.py <pasta do exercise-dataset>
Cada ligação de exercicios-mapa.py foi conferida olhando a imagem. Sem imagem exata, o exercício fica sem imagem."""
import sys,os,json,re,unicodedata,importlib.util
from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.dirname(os.path.dirname(AQ));R=sys.argv[1]
sp=importlib.util.spec_from_file_location('m',os.path.join(AQ,'exercicios-mapa.py'));m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
L=json.load(open(os.path.join(R,'exercises.json')));L=L if isinstance(L,list) else L['exercises'];D={e['id']:e['images']['flat'] for e in L}
DEST=os.path.join(RAIZ,'exercicios');os.makedirs(DEST,exist_ok=True);[os.remove(os.path.join(DEST,f)) for f in os.listdir(DEST)]
def quadros(ref):
    if ':' in ref: return [(p.split(':')[0]+'-'+p.split(':')[1],D[p.split(':')[0]][p.split(':')[1]]) for p in ref.split('+')]
    return [(ref+'-'+k,v) for k,v in D[ref].items()][:2]
chave=lambda n:re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower()).strip('-')
out={};feitos=set()
for n,(ref,nota) in m.N.items():
    q=quadros(ref)
    for nome,arq in q:
        if nome in feitos: continue
        feitos.add(nome);Image.open(os.path.join(R,arq)).convert('RGB').resize((400,400),Image.LANCZOS).save(os.path.join(DEST,nome+'.webp'),quality=74,method=6)
    out[chave(n)]=[[x[0] for x in q]]+([nota] if nota else [])
js="// RC 36.17 — gerado por fonte/arte/exercicios.py (não editar à mão). Imagens: RepDB (repdb.co), uso no app com crédito.\nwindow.MT_EXI = "+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n"
open(os.path.join(RAIZ,'fonte','app-plus','99999999-rc3617-a-exercicios-mapa.js'),'w').write(js)
t=sum(os.path.getsize(os.path.join(DEST,f)) for f in feitos and os.listdir(DEST));print(len(out),'nomes',len(feitos),'imagens',t//1024,'KB')
