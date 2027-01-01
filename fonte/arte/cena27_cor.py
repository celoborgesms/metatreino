# acerto final de cor por clima: exposicao, saturacao, tinta por canal e nevoa
import numpy as np
from PIL import Image
AL=dict(amanhecer=(77,72,18),dia=(108,113,33),tarde=(93,73,8),noite=(23,27,9),chuva=(57,63,36),neblina=(99,104,69))
T=dict(amanhecer=(.92,.92,(1,1,1),(190,180,170),.02),dia=(1.06,.95,(1,1,1),(0,0,0),0),tarde=(1.0,.95,(1.04,1,.94),(0,0,0),0),noite=(1.0,.82,(.95,1.06,1.1),(30,42,70),.03),chuva=(.96,.74,(.97,1,1.03),(140,150,156),.06),neblina=(1.0,.72,(1,1,1.02),(203,210,211),.16))
def mede(f):
    a=np.asarray(f.convert('RGBA')).astype(float);b=a[int(a.shape[0]*.93):];b=b[b[...,3]>250][:,:3];return b.mean(0)
def aplica(f,m):
    e,s,t,h,k=T[m]; e*=1.5 if ('parqueciclo' in f or 'parquepista' in f) and m=='noite' else 1;a=np.asarray(Image.open(f).convert('RGBA')).astype(float);c=a[...,:3]*e;l=(c@np.array([.3,.59,.11]))[...,None]
    c=np.clip((l+(c-l)*s)*np.array(t),0,255)*(1-k)+np.array(h)*k;a[...,:3]=np.clip(c,0,255);return Image.fromarray(a.astype('uint8'),'RGBA')
