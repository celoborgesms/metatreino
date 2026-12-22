#!/usr/bin/env python3
"""Copia o projeto para uma pasta de teste e troca o Firebase real pelo simulado."""
import shutil, sys, os, re
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst, ignore=shutil.ignore_patterns('testes', 'fonte', '*.md'))
kit = os.path.dirname(os.path.abspath(__file__))
for f in ('mock-firebase.js', 'regras-social.js', 'semente.js', 'cenarios.js'):
    if os.path.exists(os.path.join(kit, f)): shutil.copy(os.path.join(kit, f), dst)
p = os.path.join(dst, 'index.html'); s = open(p, encoding='utf-8').read()
s = re.sub(r'<script src="https://www\.gstatic\.com/firebasejs/[^"]+"></script>\n?', '', s)
s = s.replace('<title>', '<script src="./mock-firebase.js"></script>\n<script src="./regras-social.js"></script>\n<title>', 1)
s = s.replace('</body>', '<script src="./semente.js"></script>\n<script src="./cenarios.js"></script>\n</body>', 1)
s = re.sub(r'(<script src="\./app\.js\?v=[^"]+"></script>)', r'\1\n<script>window.__orig={}; for(const k of Object.getOwnPropertyNames(window)){ try{ if(typeof window[k]==="function") __orig[k]=window[k]; }catch(e){} }</script>', s)
open(p, 'w', encoding='utf-8').write(s)
# arquivos que o ZIP incremental não traz: placeholders para o service worker instalar sem erro
for nome, conteudo in (('manifest.json', '{"name":"MetaTreino","short_name":"MetaTreino","start_url":"./","display":"standalone","icons":[{"src":"icon.svg","sizes":"any","type":"image/svg+xml"}]}'),
                       ('icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>')):
    if not os.path.exists(os.path.join(dst, nome)): open(os.path.join(dst, nome), 'w').write(conteudo)
if not os.path.exists(os.path.join(dst, 'icon-512.png')):
    import base64
    open(os.path.join(dst, 'icon-512.png'), 'wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='))
if os.path.exists(os.path.join(kit, 'jspdf.umd.min.js')) and not os.path.exists(os.path.join(dst, 'jspdf.umd.min.js')): shutil.copy(os.path.join(kit, 'jspdf.umd.min.js'), dst)   # jsPDF 2.5.2 (npm), só para o site de teste
print('site pronto em', dst)
