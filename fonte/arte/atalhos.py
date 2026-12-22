"""RC 36.20 — ícones pequenos do app instalado: aviso (branco, transparente), monocromático e atalhos do toque longo.
Uso: python3 fonte/arte/atalhos.py   (precisa do Chrome + playwright)"""
import asyncio, os
from playwright.async_api import async_playwright
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
M = 'M2 21 10 8l5 7 5-12 8 18'
def marca(cor, w): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -4.5 36 33"><path d="{M}" fill="none" stroke="{cor}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/></svg>'
AT = {'treino': '<path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/>',
      'checkin': '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/>',
      'conquistas': '<path d="M8 3l4 6 4-6"/><circle cx="12" cy="15" r="6"/><path d="M12 12.6v4.8"/>',
      'progresso': '<path d="M4 20h16M7 20v-6M12 20V9M17 20V4"/>'}
def atalho(p): return f'<div style="width:100vw;height:100vh;border-radius:50%;background:linear-gradient(#0a2f3c,#081a1e);display:grid;place-items:center"><svg width="56%" viewBox="0 0 24 24" fill="none" stroke="#3fe3a4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{p}</svg></div>'
async def main():
    os.makedirs(os.path.join(RAIZ, 'atalhos'), exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        L = [('icon-aviso-96.png', 96, marca('#fff', 4.2)), ('icon-mono-512.png', 512, f'<div style="padding:20vw;box-sizing:border-box">{marca("#fff", 3)}</div>')]
        L += [(f'atalhos/{k}-{n}.png', n, atalho(v)) for k, v in AT.items() for n in (96, 192)]
        for nome, lado, html in L:
            pg = await b.new_page(viewport={'width': lado, 'height': lado})
            await pg.set_content(f'<body style="margin:0;height:{lado}px;display:grid;align-items:center">{html}</body>')
            await pg.screenshot(path=os.path.join(RAIZ, nome), omit_background=True); await pg.close()
        await b.close()
asyncio.run(main())
