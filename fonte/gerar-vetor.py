#!/usr/bin/env python3
"""Gera as variantes do avatar do Meta Assistente (personagem treinador de boné) por tema.

RC33: o símbolo do personagem é a letra M dourada (decisão do Marcelo em
2026-12-15, no lugar do V de "Vetor" e da ideia de bandeira). A imagem-fonte
ainda traz o V com seta no boné, na aba e no peito; este script apaga o V
(interpolando a cor do tecido) e desenha o M dourado nos três lugares, antes
dos recortes — todas as variantes e a página conheca herdam o M.

Uso:
    python3 fonte/gerar-vetor.py [caminho-da-imagem-fonte]

Sem argumento, procura a imagem aprovada no workspace de mídia do projeto.
Saída:
    img/vetor/<variante>.webp   avatar 256x256 (cabeça/ombros) por família de tema
    conheca/img/vetor.webp      versão 512x512 verde/dourado (marca, página conheca)

Método (validado visualmente): recorte quadrado cabeça/ombros e troca de matiz
apenas nos pixels verdes do uniforme (HSV hue 0.30-0.50, saturação > 0.18).
Rosto, pele, apito e detalhes dourados não são verdes saturados, então ficam
intactos em todas as variantes — é o que mantém o personagem reconhecível.
"""
import colorsys
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE_PADRAO = os.path.expanduser(
    "~/workspace/imagine_media/"
    "media-generation-vetor-treinador-bone-0-e3995c09-3f64-43b5-b7ff-352e98410593.webp"
)

# variante -> (matiz alvo 0..1 ou None p/ original, multiplicador de saturação)
# Matizes derivados das cores --primary reais dos temas (index.html):
#   verde    classico #10b981 / areia #0f766e / natal (verde+dourado da marca)
#   roxo     aurora #7c6cff / ametista #b197fc / claro #5b4bdb
#   azul     oceano #06b6d4 / ardosia #86a7c8
#   laranja  zepp #ff6a2b
#   vermelho rubi #c76b80 / coral #d9482b
#   dourado  anonovo #e3c77e (uniforme champanhe; símbolo continua dourado)
#   lima     amoled #b6f23a (uniforme lima sobre o preto do tema: preto sumiria
#            no fundo do avatar, o lima é a cor de destaque real do tema)
# variante -> (matiz, mult. saturação, mult. brilho) — laranja/dourado/vermelho
# ganham brilho porque o tecido original é escuro e, só trocando o matiz,
# viravam marrom/vinho apagado em vez da cor do tema.
VARIANTES = {
    "verde": (None, 1.0, 1.0),
    "roxo": (0.72, 0.95, 1.05),
    "azul": (0.55, 0.95, 1.05),
    "laranja": (0.07, 1.7, 1.65),
    "vermelho": (0.985, 1.05, 1.2),
    "dourado": (0.11, 1.05, 1.45),
    "lima": (0.22, 1.15, 1.1),
}


# --- símbolo M dourado (RC33) -------------------------------------------------
# Caixas do V antigo na fonte 1920x1280 (medidas pelos pixels dourados):
# boné x871-989 y163-239 · aba x998-1060 y304-334 · peito x1005-1123 y871-968.
SIMBOLOS = [
    # (caixa p/ apagar, centro do M, largura, altura, inclinação)
    ((858, 150, 1002, 252), (930, 201), 118, 82, -0.06),    # boné
    ((990, 296, 1070, 342), (1029, 319), 58, 34, -0.10),    # aba
    ((992, 858, 1136, 982), (1064, 920), 112, 80, -0.04),   # peito
]
DOURADO = (235, 183, 87)
DOURADO_ESCURO = (196, 138, 52)


def _apagar(img, caixa):
    """Apaga o símbolo interpolando, coluna a coluna, a cor do tecido de cima
    para baixo da caixa (acompanha a sombra do boné/jaqueta)."""
    x0, y0, x1, y1 = caixa
    px = img.load()
    for x in range(x0, x1):
        cima = px[x, max(0, y0 - 6)][:3]
        baixo = px[x, min(img.height - 1, y1 + 6)][:3]
        for y in range(y0, y1):
            t = (y - y0) / max(1, (y1 - y0))
            px[x, y] = tuple(int(cima[i] + (baixo[i] - cima[i]) * t) for i in range(3))


def _desenhar_m(img, centro, largura, altura, inclinacao):
    """M esportivo dourado como polígono (sem depender de fonte instalada)."""
    cx, cy = centro
    w, h = largura / 2, altura / 2
    # contorno do M: hastes grossas, vértice central fundo
    pts = [(-1.0, 1.0), (-1.0, -1.0), (-0.62, -1.0), (0.0, 0.28), (0.62, -1.0),
           (1.0, -1.0), (1.0, 1.0), (0.62, 1.0), (0.62, -0.28), (0.0, 0.72),
           (-0.62, -0.28), (-0.62, 1.0)]
    # desenha numa camada 4x e reduz (antialiasing) com leve inclinação
    escala = 4
    camada = Image.new("RGBA", (int(largura * escala * 1.4), int(altura * escala * 1.4)), (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    ox, oy = camada.width / 2, camada.height / 2
    poly = [(ox + (px * w + inclinacao * (-py) * h) * escala, oy + py * h * escala) for px, py in pts]
    d.polygon(poly, fill=DOURADO + (255,))
    # fio de sombra embaixo p/ assentar no tecido
    sombra = Image.new("RGBA", camada.size, (0, 0, 0, 0))
    ds = ImageDraw.Draw(sombra)
    ds.polygon([(x, y + 3 * escala) for x, y in poly], fill=(0, 0, 0, 90))
    sombra = sombra.filter(ImageFilter.GaussianBlur(2 * escala))
    camada = Image.alpha_composite(sombra, camada)
    camada = camada.resize((camada.width // escala, camada.height // escala), Image.LANCZOS)
    img.paste(camada, (int(cx - camada.width / 2), int(cy - camada.height / 2)), camada)


def trocar_simbolo(img):
    """V com seta -> M dourado no boné, na aba e no peito."""
    for caixa, centro, largura, altura, inclinacao in SIMBOLOS:
        _apagar(img, caixa)
        _desenhar_m(img, centro, largura, altura, inclinacao)
    return img



def recorte_avatar(img):
    """Quadrado cabeça/ombros: x 28%-72%, y 0-78% da fonte 1920x1280."""
    w, h = img.size
    lado = int(w * 0.44)
    x0 = int(w * 0.28)
    y0 = 0
    return img.crop((x0, y0, x0 + lado, min(h, y0 + lado)))


def recolorir(img, matiz_alvo, sat_mult, val_mult=1.0):
    if matiz_alvo is None:
        return img.copy()
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y][:3]
            hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.30 <= hue <= 0.50 and sat > 0.18:
                # preserva a variação de luz/sombra do tecido em torno do matiz alvo
                novo_hue = (matiz_alvo + (hue - 0.40) * 0.35) % 1.0
                nova_sat = min(1.0, sat * sat_mult)
                nr, ng, nb = colorsys.hsv_to_rgb(novo_hue, nova_sat, min(1.0, val * val_mult))
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255))
    return img


def main():
    fonte = sys.argv[1] if len(sys.argv) > 1 else FONTE_PADRAO
    if not os.path.exists(fonte):
        sys.exit(f"imagem-fonte não encontrada: {fonte}")
    img = trocar_simbolo(Image.open(fonte).convert("RGB"))
    avatar = recorte_avatar(img).resize((256, 256), Image.LANCZOS)

    destino = os.path.join(RAIZ, "img", "vetor")
    os.makedirs(destino, exist_ok=True)
    total = 0
    for nome, (matiz, sat, val) in VARIANTES.items():
        var = recolorir(avatar.copy(), matiz, sat, val)
        caminho = os.path.join(destino, nome + ".webp")
        var.save(caminho, "WEBP", quality=82, method=6)
        tam = os.path.getsize(caminho)
        total += tam
        print(f"img/vetor/{nome}.webp  {tam // 1024} KB")
    print(f"total avatar: {total // 1024} KB em {len(VARIANTES)} variantes")

    # página conheca: verde/dourado fixo (marca), maior para a seção do assistente
    w, h = img.size
    lado = int(w * 0.52)
    x0 = int((w - lado) / 2)
    grande = img.crop((x0, 0, x0 + lado, min(h, lado))).resize((512, 512), Image.LANCZOS)
    caminho = os.path.join(RAIZ, "conheca", "img", "vetor.webp")
    grande.save(caminho, "WEBP", quality=84, method=6)
    print(f"conheca/img/vetor.webp  {os.path.getsize(caminho) // 1024} KB")


if __name__ == "__main__":
    main()
