// =====================================================================
// RC 36.32 — COMPARTILHAR UMA CONQUISTA: a carta inteira, no centro, como ela é no app. Teste: testes/ia/rc3632_cartas.py
//  • O cartão antigo cortava a carta num canto e repetia nome e descrição embaixo. Agora a imagem É a carta: moldura, raridade, nome e texto.
//  • Fundo padrão: a própria ilustração, desfocada. A foto da galeria e os cenários do app continuam disponíveis.
//  • Só para conquistas com carta. Treino, corrida, coleção, desafio e a conquista especial continuam como estão.
// =====================================================================
(function(){
  if(typeof window.mtsDesenhar !== 'function' || !window.MT_CARTAS) return;
  const COR = { comum:['#f3f7f8','#8b9aa1','#ccd6da'], incomum:['#ffe0c6','#c3713f','#f0b48c'], rara:['#f2f8ff','#6fa3d4','#b9d8f5'], epica:['#fff0c0','#c08a35','#ecc67c'], lendaria:['#fff6d2','#e0a02c','#ffd67a'], secreta:['#f4edff','#8f6fe0','#cdb8ff'] }, PED = { comum:1, incomum:2, rara:3, epica:4, lendaria:5, secreta:0 };
  const CAT = { geral:'Geral', streak:'Constância', lift:'Musculação', run:'Corrida', walk:'Caminhada', bike:'Bike', cali:'Calistenia', hibrido:'Híbrido', dupla:'Em dupla' };
  const img = {}, pega = u => img[u] || (img[u] = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete img[u]; ok(null); }; i.src = u; }));
  const fam = () => getComputedStyle(document.body).fontFamily || 'sans-serif';
  function letra(x, peso, tam, estreita){ x.font = `${peso} ${tam}px ${fam()}`; try{ x.fontStretch = estreita ? 'extra-condensed' : 'normal'; }catch(e){} }
  function linhas(x, t, larg){ const L = []; let l = ''; String(t || '').split(/\s+/).forEach(p => { const n = l ? l + ' ' + p : p; if(!l || x.measureText(n).width <= larg) l = n; else { L.push(l); l = p; } }); if(l) L.push(l); return L; }
  // a carta desenhada em qualquer tamanho (mesmas medidas da carta do app: centésimos da largura)
  async function carta(id, L){
    const t = TROPHIES.find(q => q.id === id), [r, , de] = MT_CARTAS[id], A = Math.round(L*1.4), c = document.createElement('canvas'); c.width = L; c.height = A; const x = c.getContext('2d'), q = L/100, K = COR[r];
    const [im, fio] = await Promise.all([pega(`./cartas/${id}.webp`).then(i => i || pega(`./cartas/m/${id}.webp`)), pega(`./cartas/f-${r}.svg`)]); if(!im) return null;
    _mtsRet(x, 0, 0, L, A, q*4.8); x.clip(); x.drawImage(im, 0, 0, L, A);
    const g = x.createLinearGradient(0, 0, 0, A); [[0, .55], [.2, 0], [.54, 0], [.76, .80], [1, .95]].forEach(p => g.addColorStop(p[0], `rgba(5,8,11,${p[1]})`)); x.fillStyle = g; x.fillRect(0, 0, L, A); if(fio) x.drawImage(fio, 0, 0, L, A);
    const e = q*11.2, larg = L - e*2, len = r === 'lendaria'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = q*1.2;
    letra(x, 720, q*4.3); x.textAlign = 'left'; x.fillText(CAT[t.cat] || 'Geral', e, q*(len ? 16.8 : 14.4)); x.textAlign = 'right'; x.fillText(cqXpDe(t) + ' XP', L - e, q*(len ? 16.8 : 14.4)); x.textAlign = 'left'; x.shadowBlur = q*2.4;
    letra(x, 450, q*4.3); const D = linhas(x, de, larg); let nt = q*12.6, N; do { letra(x, 830, nt, true); N = linhas(x, t.name, larg); nt *= .95; } while((N.length > 2 || N.some(n => x.measureText(n).width > larg)) && nt > q*6); nt /= .95;
    let y = A - q*(len ? 14.4 : 12.4) - (D.length - 1)*q*5.7; x.fillStyle = '#dbe3e6'; letra(x, 450, q*4.3); D.forEach((l, i) => x.fillText(l, e, y + i*q*5.7));
    y -= q*7.6; x.fillStyle = '#fff'; letra(x, 830, nt, true); N.slice().reverse().forEach((l, i) => x.fillText(l, e, y - i*nt*.97)); y -= (N.length - 1)*nt*.97 + nt*.80 + q*3.6;
    x.shadowBlur = 0; let px = e + q*1.8; const pedra = cheia => { x.save(); x.translate(px, y - q*1.3); x.rotate(Math.PI/4); const s = q*2.5, h = x.createLinearGradient(-s/2, -s/2, s/2, s/2); h.addColorStop(0, K[0]); h.addColorStop(1, K[1]); if(cheia){ x.fillStyle = h; x.fillRect(-s/2, -s/2, s, s); } else { x.globalAlpha = .55; x.strokeStyle = K[1]; x.lineWidth = q*.34; x.strokeRect(-s/2, -s/2, s, s); } x.restore(); px += q*4.7; };
    if(PED[r]) for(let i = 0; i < 5; i++) pedra(i < PED[r]); else pedra(true); x.fillStyle = K[2]; letra(x, 760, q*4.4); x.fillText(mtCartas.NOME[r], px - q*.4, y); return c; }

  const des0 = window.mtsDesenhar;
  window.mtsDesenhar = async function(cv, d, o){
    o = o || MTS; if(!d || !d.carta || !MT_CARTAS[d.carta]) return des0.apply(this, arguments);
    const F = MTS_FORMATOS[o.fmt] || MTS_FORMATOS.story, W = F.w, H = F.h, est = o.foto ? 'foto' : o.estiloCarta || 'carta'; try{ await document.fonts.ready; }catch(e){}
    const story = H/W > 1.5, topo = W*(story ? .20 : .115), base = W*(story ? .24 : .125), aC = Math.min(H - topo - base, W*(story ? .80 : .82)*1.4), lC = Math.round(aC/1.4), C = await carta(d.carta, lC); if(!C) return des0.apply(this, arguments);
    const q = document.createElement('canvas'); q.width = W; q.height = H; const x = q.getContext('2d');
    if(o.foto){ const e = Math.max(W/o.foto.width, H/o.foto.height)*(o.zoom || 1), iw = o.foto.width*e, ih = o.foto.height*e, l = v => Math.max(-1, Math.min(1, v || 0)); x.drawImage(o.foto, (W - iw)/2 + l(o.px)*Math.max(0, (iw - W)/2), (H - ih)/2 + l(o.py)*Math.max(0, (ih - H)/2), iw, ih); x.fillStyle = `rgba(0,0,0,${.12 + (o.escurecer == null ? .45 : o.escurecer)*.7})`; x.fillRect(0, 0, W, H); }
    else if(est === 'carta'){ const im = await pega(`./cartas/m/${d.carta}.webp`) || await pega(`./cartas/${d.carta}.webp`), p = document.createElement('canvas'); p.width = 28; p.height = Math.round(28*H/W); const z = p.getContext('2d'), e = Math.max(p.width/im.width, p.height/im.height)*1.12; z.imageSmoothingQuality = 'high'; z.drawImage(im, (p.width - im.width*e)/2, (p.height - im.height*e)/2, im.width*e, im.height*e);
      const m = document.createElement('canvas'); m.width = 180; m.height = Math.round(180*H/W); const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(p, 0, 0, m.width, m.height); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); x.fillStyle = 'rgba(5,9,13,.50)'; x.fillRect(0, 0, W, H); }
    else { const tmp = Object.assign({}, o, { estilo:est }); await des0.call(this, document.createElement('canvas'), Object.assign({}, d, { carta:null, medalha:null }), tmp); if(window.mt3619Fundo) window.mt3619Fundo(x, W, H, est); x.fillStyle = 'rgba(5,9,13,.30)'; x.fillRect(0, 0, W, H); }
    const v = x.createRadialGradient(W/2, H/2, W*.35, W/2, H/2, H*.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    // marca no alto, carta no centro, data e endereço embaixo
    const s = W*.036, yM = topo*(story ? .56 : .54); letra(x, 800, s); if(x.letterSpacing !== undefined) x.letterSpacing = s*.2 + 'px'; const lt = x.measureText('METATREINO').width, lm = s*1.75; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; const x0 = (W - lt - lm - s*.7)/2; if(window.mt3619Marca) window.mt3619Marca(x, x0, yM - lm*.4, lm, '#fff'); x.fillText('METATREINO', x0 + lm + s*.7, yM + s*.04); if(x.letterSpacing !== undefined) x.letterSpacing = '0px';
    const cx0 = (W - lC)/2, cy = topo + (H - topo - base - aC)/2, cor = COR[MT_CARTAS[d.carta][0]][1]; x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = W*.05; x.shadowOffsetY = W*.022; x.drawImage(C, cx0, cy, lC, aC); x.restore(); x.save(); x.globalAlpha = .5; x.shadowColor = cor; x.shadowBlur = W*.05; x.strokeStyle = cor; x.lineWidth = W*.0022; _mtsRet(x, cx0, cy, lC, aC, lC*.048); x.stroke(); x.restore();
    const nome = o.nome && _mtsPrimeiroNome(), quando = d.data ? _mtsData(d.data) : '', txt = [nome, quando ? (nome ? 'conquistou em ' : 'Conquistada em ') + quando : ''].filter(Boolean).join(' '), yb = cy + aC + (H - cy - aC)*(story ? .30 : .36); x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = W*.01;
    if(story){ letra(x, 650, W*.034); x.fillStyle = '#fff'; x.fillText(txt, W/2, yb); letra(x, 600, W*.029); x.fillStyle = 'rgba(255,255,255,.78)'; x.fillText('metatreino.app', W/2, yb + W*.058); }
    else { letra(x, 600, W*.028); x.fillStyle = 'rgba(255,255,255,.88)'; x.fillText([txt, 'metatreino.app'].filter(Boolean).join('  ·  '), W/2, cy + aC + (H - cy - aC)/2); }
    cv.width = W; cv.height = H; cv.getContext('2d').drawImage(q, 0, 0); };

  // ---------- opções: a carta não tem "Disposição", e o fundo dela é guardado à parte ----------
  const ab0 = window.mtsAbrir, es0 = window.mtsEstilo;
  window.mtsAbrir = function(d){ if(d && d.carta) MTS.estiloCarta = _mtsPref('fundo_carta', 'carta'); const r = ab0.apply(this, arguments); if(!d || !d.carta) return r;
    const m = $('modal-inner'), L = [...m.querySelectorAll('.mts-sec')], tira = L.find(e => e.textContent === 'Disposição'); if(tira){ const c = tira.nextElementSibling; if(c && c.classList.contains('mts-chips')) c.remove(); tira.remove(); } L.filter(e => e.textContent === 'Marca').forEach(e => { if(e.nextElementSibling) e.nextElementSibling.remove(); e.remove(); });
    const g = m.querySelector('.mts-chips[aria-label="Estilo"]'); if(g){ g.insertAdjacentHTML('afterbegin', `<button type="button" role="radio" onclick="mtsEstilo('carta')">Da carta</button>`); g.querySelectorAll('button').forEach(b => { const on = (b.getAttribute('onclick') || '').includes(`'${MTS.estiloCarta}'`); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }
    return r; };
  window.mtsEstilo = function(k){ if(!MTS.d || !MTS.d.carta) return es0.apply(this, arguments); _mtsSalvaPref('fundo_carta', k); mtsAbrir(MTS.d, MTS.classico); };
  window.mtCartaImagem = carta;
})();
