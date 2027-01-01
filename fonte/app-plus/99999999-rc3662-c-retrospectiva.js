// =====================================================================
// RC 36.62 — RETROSPECTIVA DO ANO. Teste: testes/ia/rc3662_retrospectiva.py
//  Um vídeo vertical (9:16) do ano da pessoa: o vale vai do amanhecer à noite enquanto os números aparecem, e no fim fica um cartão com o resumo.
//  • De 26/12 a 31/1. Aparece no Início (dá para dispensar) e em Progresso. Precisa de 3 meses de treino: treinos em 3 meses diferentes e 90 dias desde o primeiro do ano.
//    O dono do app vê antes disso, para testar.
//  • Só lê: o que está no aparelho e o arquivo do semestre (no máximo 2 documentos por ano). Não grava nada no Firebase; o vídeo é feito e fica no aparelho.
//  • Nada é inventado: cena sem dado não entra; quem começou no meio do ano vê "desde agosto". Sem o arquivo carregado, não abre com número pela metade.
//  • Não mostra peso corporal, percurso nem mapa. Trilha original em -e-som.js; o vídeo (-d-video.js) sai com ou sem som.
//  • Uma função só (quadro) desenha a tela, o vídeo e a imagem: o que se vê é o que se compartilha.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], DIA = 864e5;
  const anoDe = d => { d = d || new Date(); return d.getMonth() === 11 && d.getDate() >= 26 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : 0; };
  const nb = (v, c) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits:c || 0, maximumFractionDigits:c || 0 });
  const chaveD = t => { const d = new Date(t); return d.getFullYear()*1e4 + (d.getMonth() + 1)*100 + d.getDate(); };

  // ---------- as contas (pura: recebe o que arqDados devolve) ----------
  function contas(D, ano, extra){
    extra = extra || {}; const a = new Date(ano, 0, 1).getTime(), b = new Date(ano + 1, 0, 1).getTime(), no = t => +t >= a && +t < b;
    const L = (D.lift || []).filter(x => no(x.at)), R = (D.run || []).filter(x => no(x.at)), T = L.map(x => ({ at:+x.at, m:'lift', min:+x.duration || 0 })).concat(R.map(x => ({ at:+x.at, m:/bike|cicl|pedal/i.test(x.activity || '') ? 'bike' : /caminhada|walk/i.test(x.activity || '') ? 'walk' : 'run', min:+x.duration || 0, km:Math.max(0, +x.distance || 0) }))).sort((x, y) => x.at - y.at);
    const o = { ano, treinos:T.length, lift:L.length, min:Math.round(T.reduce((s, x) => s + x.min, 0)), dias:{}, km:{ run:0, walk:0, bike:0 }, n:{ run:0, walk:0, bike:0 }, volMes:Array(12).fill(0), vol:0, series:0 };
    T.forEach(x => { const k = chaveD(x.at); (o.dias[k] = o.dias[k] || new Set()).add(x.m); if(x.m !== 'lift'){ o.km[x.m] += x.km; o.n[x.m]++; if(x.m === 'run' && x.km > ((o.maior || {}).km || 0)) o.maior = { km:x.km, at:x.at }; } });
    o.nDias = Object.keys(o.dias).length; o.kmTot = o.km.run + o.km.walk + o.km.bike; o.desde = T.length ? T[0].at : 0;
    // carga: séries completas quando existem; senão o resumo da sessão
    const cresce = []; new Set([...Object.keys(D.prog || {}), ...Object.keys(D.resumo || {})]).forEach(ex => { const vis = new Set(), P = []; if((extra.tempo || (() => false))(ex)) return;   // prancha e afins guardam segundos: não entram na carga
      ((D.prog || {})[ex] || []).forEach(p => { if(!p || !p.sets || !p.sets.length) return; vis.add(+p.date); if(!no(p.date)) return; const v = p.sets.reduce((s, q) => s + (+q.peso || 0)*(+q.reps || 0), 0); o.vol += v; o.volMes[new Date(+p.date).getMonth()] += v; o.series += p.sets.length; P.push({ t:+p.date, kg:Math.max(0, ...p.sets.map(q => +q.peso || 0)) }); });
      ((D.resumo || {})[ex] || []).forEach(r => { if(vis.has(+r.d) || !no(r.d)) return; o.vol += +r.v || 0; o.volMes[new Date(+r.d).getMonth()] += +r.v || 0; P.push({ t:+r.d, kg:+r.p || 0 }); });
      const S = P.filter(p => p.kg > 0).sort((x, y) => x.t - y.t); if(S.length < 5 || S[S.length - 1].t - S[0].t < 35*DIA) return;
      const i = Math.max(S[0].kg, S[1].kg), f = Math.max(...S.slice(-3).map(x => x.kg)); if(f > i) cresce.push({ ex, de:i, para:f, pct:Math.round((f/i - 1)*100), pts:S, n:S.length }); });
    o.vol = Math.round(o.vol); o.cresce = cresce.sort((x, y) => (y.n >= 8) - (x.n >= 8) || y.pct - x.pct)[0] || null;
    // ritmo: melhor mês, dia preferido e semanas seguidas
    const pm = Array(12).fill(0), ps = Array(7).fill(0), sem = new Set(); Object.keys(o.dias).forEach(k => { const d = new Date(k/1e4 | 0, (k/100 | 0) % 100 - 1, k % 100, 12); pm[d.getMonth()]++; ps[d.getDay()]++; const s = new Date(d); s.setDate(d.getDate() - (d.getDay() + 6) % 7); sem.add(Math.round(s.getTime()/(7*DIA))); });
    o.porMes = pm; const mm = Math.max(...pm); o.mes = pm.filter(x => x === mm).length === 1 && mm ? { m:pm.indexOf(mm), n:mm } : null; const sm = Math.max(...ps); o.dia = ps.filter(x => x === sm).length === 1 && sm > 3 ? { d:ps.indexOf(sm), n:sm } : null;
    let seq = 0, at = 0, ant = -9; [...sem].sort((x, y) => x - y).forEach(s => { at = s === ant + 1 ? at + 1 : 1; ant = s; seq = Math.max(seq, at); }); o.semanas = seq;
    o.cartas = (extra.cartas || []).filter(c => no(c.at)); return o;
  }

  // ---------- cenas: só entra a que tem o que mostrar ----------
  // As durações são múltiplos de 1,2 s, dois tempos da música: toda troca de cena cai na batida.
  function roteiro(o){ const C = [{ k:'abre', d:3.6, f:'amanhecer' }];
    if(o.vol >= 500) C.push({ k:'carga', d:4.8, f:'dia' }); if(o.cresce) C.push({ k:'forca', d:4.8, f:'dia' }); if(o.kmTot >= 1) C.push({ k:'km', d:4.8, f:'tarde' });
    C.push({ k:'luzes', d:4.8, f:'noite' }); if((o.mes && 1) + (o.dia ? 1 : 0) + (o.semanas > 1 ? 1 : 0) >= 2) C.push({ k:'ritmo', d:4.8, f:'noite' }); if(o.cartas.length) C.push({ k:'cartas', d:3.6, f:'noite' }); C.push({ k:'fim', d:6, f:'noite' });
    let t = 0; C.forEach(c => { c.t = t; t += c.d; }); C.total = t; return C; }
  const COR = { lift:'255,196,92', run:'96,190,255', walk:'150,226,140', bike:'255,138,120' }, NM = { lift:'Musculação', run:'Corrida', walk:'Caminhada', bike:'Bike' };
  const ALTO = { amanhecer:['#2b2a52', '#7d6484'], dia:['#0a2f63', '#2a6fae'], tarde:['#3a1a3c', '#a14f3a'], noite:['#04071a', '#0a1230'] };

  // ---------- fundo: a paisagem do app, com o céu continuado para cima ----------
  async function fundos(R, W, H){ const F = {}, ks = [...new Set(R.map(c => c.f))], V = { amanhecer:'c', dia:'m', tarde:R.o && R.o.km.bike > R.o.km.run + R.o.km.walk ? 'cic' : R.o && R.o.km.walk > R.o.km.run ? 'cam' : 'c', noite:'d' };
    for(const k of ks){ const q = await MT3650.quadro(V[k], k).catch(() => null), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, H*.56); s.addColorStop(0, ALTO[k][0]); s.addColorStop(1, ALTO[k][1]); g.fillStyle = s; g.fillRect(0, 0, W, H);
      if(q){ const h = Math.round(W*q.height/q.width), y = H - h, m = document.createElement('canvas'); m.width = W; m.height = h; const x = m.getContext('2d'); x.drawImage(q, 0, 0, W, h); x.globalCompositeOperation = 'destination-in'; const d = x.createLinearGradient(0, 0, 0, h*.34); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, '#000'); x.fillStyle = d; x.fillRect(0, 0, W, h); g.drawImage(m, 0, y); }
      if(k === 'noite') for(let i = 0; i < 190; i++){ const r = n => { const z = Math.sin(i*91.7 + n*37.3)*43758.5; return z - Math.floor(z); }; g.fillStyle = `rgba(226,234,255,${.15 + .6*r(3)})`; g.beginPath(); g.arc(r(1)*W, r(2)*H*.52, (.7 + 1.5*r(4))*W/1080, 0, 7); g.fill(); }
      F[k] = c; }
    return F; }

  // o que pesava em cada quadro: sombra borrada em todo texto, medir o texto de novo e criar um degradê por luz. Agora as medidas ficam guardadas e as luzes são uma figura pronta.
  const medidas = new Map(), brilhos = {}; let fonteAtual = '';
  const mede = (g, s) => { const k = fonteAtual + '|' + s; let v = medidas.get(k); if(v === undefined){ if(medidas.size > 4000) medidas.clear(); v = g.measureText(s).width; medidas.set(k, v); } return v; };
  const figura = cor => { if(brilhos[cor]) return brilhos[cor]; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), s = x.createRadialGradient(48, 48, 0, 48, 48, 48); s.addColorStop(0, `rgba(${cor},1)`); s.addColorStop(.35, `rgba(${cor},.32)`); s.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = s; x.fillRect(0, 0, 96, 96); return brilhos[cor] = c; };
  const lim = x => Math.max(0, Math.min(1, x)), sai = x => 1 - Math.pow(1 - lim(x), 3), fase = (t, a, b) => sai((t - a)/(b - a));
  function quadro(g, W, H, t, o, R, F){
    const u = W/1080, i = Math.max(0, R.findIndex((c, k) => t < c.t + c.d || k === R.length - 1)), c = R[i], tc = t - c.t, fim = i === R.length - 1, fora = fim ? 1 : 1 - fase(tc, c.d - .42, c.d - .06);
    const fundo = (k, al) => { const im = F[k]; if(!im) return; const p = R.filter(x => x.f === k), z = 1.015 + .055*lim((t - p[0].t)/(p[p.length - 1].t + p[p.length - 1].d - p[0].t)); g.globalAlpha = al; g.drawImage(im, W/2 - W*z/2, H - H*z, W*z, H*z); g.globalAlpha = 1; };
    fundo(c.f, 1); if(!fim && R[i + 1].f !== c.f && tc > c.d - .5) fundo(R[i + 1].f, lim((tc - c.d + .5)/.5));
    if(c.k !== 'abre'){ const v = (c.k === 'fim' ? .5 : c.k === 'luzes' ? .3 : .16)*fase(tc, 0, .6)*fora; const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, `rgba(3,8,20,${v})`); s.addColorStop(.62, `rgba(3,8,20,${v})`); s.addColorStop(1, `rgba(3,8,20,${v*(c.k === 'fim' ? 1.5 : .3)})`); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    g.textBaseline = 'alphabetic';
    const fonte = (px, p, num) => { const f = `${p || 600} ${px*u}px ${num ? 'Archivo' : 'Outfit'}, system-ui, sans-serif`; fonteAtual = f; g.font = f; try{ g.fontStretch = num ? 'semi-condensed' : 'normal'; }catch(e){} };
    const larg = (s, px, p, num, max) => { do{ fonte(px, p, num); if(mede(g, s) <= max*u) break; px -= 4; }while(px > 24); return px; };
    const txt = (s, x, y, px, op) => { op = op || {}; const a = fase(tc, op.em || 0, (op.em || 0) + .55)*fora; if(a <= .004) return; px = op.max ? larg(s, px, op.p, op.num, op.max) : px; fonte(px, op.p, op.num); g.textAlign = op.al || 'left'; g.globalAlpha = a*(op.o || 1); g.fillStyle = op.c || '#fff'; g.fillText(s, x*u, (y + (1 - a)*26)*u); g.globalAlpha = 1; };
    const X = 80, LG = 920, conta = (v, a, b) => v*fase(tc, a, b), luz = (x, y, r, cor, a) => { const q = g.globalAlpha; g.globalAlpha = q*Math.min(1, a); g.drawImage(figura(cor), x - r, y - r, r*2, r*2); g.globalAlpha = q; };
    const barra = (x, y, w, h, r) => { g.beginPath(); if(g.roundRect) g.roundRect(x*u, y*u, Math.max(.1, w*u), Math.max(.1, h*u), Math.min(r, h/2, w/2)*u); else g.rect(x*u, y*u, w*u, h*u); g.fill(); };

    if(c.k === 'abre'){
      txt(o.nome ? o.nome + ',' : 'Atleta,', X, 330, 62, { p:600, em:.25, max:LG }); txt('este foi o seu ano', X, 410, 62, { p:600, em:.4 });
      const s = String(o.ano), px = larg(s, 520, 900, 1, LG); fonte(px, 900, 1); g.textAlign = 'left'; let x = X*u; for(let k = 0; k < s.length; k++){ const a = fase(tc, .7 + k*.12, 1.5 + k*.12), l = mede(g, s[k]); g.save(); g.beginPath(); g.rect(0, 440*u, W, (px*.80 + 24)*u); g.clip(); g.fillStyle = '#fff'; g.globalAlpha = lim(a*1.4)*fora; g.fillText(s[k], x, (440 + px*.76 + (1 - a)*px*.8)*u); g.restore(); x += l; }
      txt(o.desdeTxt || 'de janeiro a dezembro', X, 440 + px*.76 + 92, 46, { p:500, em:1.7, o:.92 });
    }
    if(c.k === 'carga'){
      txt('Você levantou', X, 270, 58, { em:.1 }); const v = conta(o.vol, .3, 2.2), ton = o.vol >= 1e6, s = ton ? nb(v/1000) : nb(v), px = larg(ton ? nb(o.vol/1000) : nb(o.vol), 300, 900, 1, LG); txt(s, X, 300 + px*.80, px, { p:900, num:1, em:.2 }); const y = 300 + px*.80; txt(ton ? 'toneladas na musculação' : 'quilos na musculação', X, y + 84, 58, { em:.45 });
      const carros = Math.round(o.vol/1000); if(carros >= 2) txt(`O peso de uns ${nb(carros)} carros de 1 tonelada`, X, y + 160, 42, { p:500, em:1.9, o:.92, max:LG });
      const mx = Math.max(...o.volMes), y1 = 1010, h1 = Math.min(230, y1 - y - 220); o.volMes.forEach((q, k) => { const a = fase(tc, .7 + k*.07, 1.6 + k*.07), w = LG/12, x = X + k*w; g.globalAlpha = fora*lim(a*2); g.fillStyle = 'rgba(255,255,255,.20)'; barra(x + 8, y1 - 6, w - 16, 6, 3); if(q > 0){ g.fillStyle = q === mx ? 'rgb(255,196,92)' : 'rgba(255,255,255,.86)'; const h = Math.max(8, h1*q/mx*a); barra(x + 8, y1 - h, w - 16, h, 10); } g.globalAlpha = 1; txt(MESES[k][0].toUpperCase(), x + w/2, y1 + 46, 30, { p:700, em:.8, al:'center', o:.9 }); });
    }
    if(c.k === 'forca'){
      const e = o.cresce; txt('Onde você mais cresceu', X, 270, 58, { em:.1 }); txt(e.nome, X, 356, 72, { p:800, em:.25, max:LG });
      const p1 = `${nb(e.de, e.de % 1 ? 1 : 0)}`, v = e.de + (e.para - e.de)*fase(tc, .9, 2), p2 = nb(e.para % 1 ? v : Math.round(v), e.para % 1 ? 1 : 0); txt('de ' + p1 + ' kg para', X, 450, 50, { p:500, em:.5, o:.94 }); const px = larg(p2, 260, 900, 1, 640); txt(p2, X, 470 + px*.80, px, { p:900, num:1, em:.7, c:'#ffd27a' }); fonte(px, 900, 1); const lx = mede(g, p2)/u; txt('kg', X + lx + 22, 470 + px*.80, 84, { p:800, em:.8, c:'#ffd27a' });
      const P = e.pts, y0 = 760, y1 = 1000, mn = Math.min(...P.map(q => q.kg)), mx = Math.max(...P.map(q => q.kg)), t0 = P[0].t, t1 = P[P.length - 1].t, pt = q => [(X + LG*(q.t - t0)/(t1 - t0))*u, (y1 - (y1 - y0)*(q.kg - mn)/Math.max(1, mx - mn))*u], k = fase(tc, 1, 2.6); g.save(); g.beginPath(); g.rect(0, 0, (X + LG*k + 14)*u, H); g.clip(); g.globalAlpha = fora; g.strokeStyle = '#fff'; g.lineWidth = 7*u; g.lineJoin = g.lineCap = 'round'; g.beginPath(); P.forEach((q, n) => { const [x, y] = pt(q); n ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore(); if(k > .97){ const [x, y] = pt(P[P.length - 1]); g.globalAlpha = fora; luz(x, y, 60*u, COR.lift, .9); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(x, y, 13*u, 0, 7); g.fill(); g.globalAlpha = 1; }
      txt(`+${e.pct}% em ${e.n} treinos`, X, 1070, 42, { p:600, em:2, o:.95 });
    }
    if(c.k === 'km'){
      const v = conta(o.kmTot, .3, 2.2), dec = o.kmTot < 100 ? 1 : 0, px = larg(nb(o.kmTot, dec), 330, 900, 1, 700); txt('Você percorreu', X, 270, 58, { em:.1 }); txt(nb(v, dec), X, 300 + px*.80, px, { p:900, num:1, em:.2 }); fonte(px, 900, 1); const lx = mede(g, nb(v, dec))/u, y = 300 + px*.80; txt('km', X + lx + 24, y, 100, { p:800, em:.3 });
      const L = ['run', 'walk', 'bike'].filter(m => o.km[m] > 0).sort((a, b) => o.km[b] - o.km[a]), mx = Math.max(...L.map(m => o.km[m])); L.forEach((m, n) => { const yy = y + 130 + n*112, a = fase(tc, .8 + n*.2, 2 + n*.2); txt(NM[m], X, yy, 44, { p:600, em:.7 + n*.2 }); txt(nb(o.km[m], o.km[m] < 100 ? 1 : 0) + ' km', X + LG, yy, 44, { p:800, em:.8 + n*.2, al:'right' }); g.globalAlpha = fora*lim(a*2); g.fillStyle = 'rgba(255,255,255,.22)'; barra(X, yy + 20, LG, 14, 7); g.fillStyle = `rgb(${COR[m]})`; barra(X, yy + 20, Math.max(14, LG*o.km[m]/mx*a), 14, 7); g.globalAlpha = 1; });
      if(o.maior && o.maior.km >= 1){ const d = new Date(o.maior.at); txt(`Maior corrida: ${nb(o.maior.km, 1)} km, em ${d.getDate()} de ${MESES[d.getMonth()]}`, X, y + 150 + L.length*112, 40, { p:500, em:1.8, o:.95, max:LG }); }
    }
    if(c.k === 'luzes'){
      const k = lim((tc - .5)/3), ks = Object.keys(o.dias).map(Number).sort((a, b) => a - b), dia = Math.floor(k*366), nd = (a, m, d) => Math.round((new Date(a, m, d, 12) - new Date(a, 0, 1, 12))/DIA); let n = 0; const x0 = 122, y0 = 300, cx = (LG - 42)/11.6, cy = 21.4;
      for(let m = 0; m < 12; m++){ const nn = new Date(o.ano, m + 1, 0).getDate(); txt(MESES[m].slice(0, 3), x0 + m*cx, y0 - 34, 28, { p:600, em:.1 + m*.03, al:'center', o:.8 }); g.globalAlpha = fase(tc, .1, .6)*fora; g.fillStyle = 'rgba(200,216,255,.20)'; for(let d = 1; d <= nn; d++){ if(o.dias[o.ano*1e4 + (m + 1)*100 + d]) continue; g.beginPath(); g.arc((x0 + m*cx)*u, (y0 + d*cy)*u, 3.2*u, 0, 7); g.fill(); } }
      g.globalAlpha = 1; ks.forEach(q => { const m = (q/100 | 0) % 100 - 1, d = q % 100, z = nd(o.ano, m, d); if(z > dia && k < 1) return; n++; const x = (x0 + m*cx)*u, y = (y0 + d*cy)*u, M = [...o.dias[q]], cor = COR[M[0]], q2 = k < 1 ? lim(1 - (dia - z)/26) : 0; g.globalAlpha = fora; luz(x, y, (21 + 26*q2)*u, cor, .75 + .25*q2); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(x, y, (4.8 + 3*q2)*u, 0, 7); g.fill(); if(M[1]){ g.strokeStyle = `rgb(${COR[M[1]]})`; g.lineWidth = 2.6*u; g.beginPath(); g.arc(x, y, 9.5*u, 0, 7); g.stroke(); } g.globalAlpha = 1; });
      const s = String(n), px = 190; txt(s, X, 1172, px, { p:900, num:1, em:.2 }); fonte(px, 900, 1); const lx = mede(g, s)/u; txt(n === 1 ? 'dia de treino' : 'dias de treino', X + lx + 28, 1108, 54, { p:700, em:.3 }); txt('Cada luz é um deles', X + lx + 28, 1170, 42, { p:500, em:.6, o:.9 });
      const M = ['lift', 'run', 'walk', 'bike'].filter(m => m === 'lift' ? o.lift : o.n[m]); if(M.length > 1){ let x = X; M.forEach((m, j) => { const a = fase(tc, 1 + j*.1, 1.6 + j*.1)*fora; g.globalAlpha = a; g.fillStyle = `rgb(${COR[m]})`; g.beginPath(); g.arc((x + 10)*u, 1229*u, 10*u, 0, 7); g.fill(); g.globalAlpha = 1; txt(NM[m], x + 32, 1241, 34, { p:600, em:1 + j*.1, o:.95 }); fonte(34, 600); x += 32 + mede(g, NM[m])/u + 38; }); }
    }
    if(c.k === 'ritmo'){
      txt('O seu ritmo', X, 270, 58, { em:.1 }); const L = []; if(o.semanas > 1) L.push([String(o.semanas), 'semanas seguidas', 'sem deixar nenhuma vazia']); if(o.mes) L.push([MESES[o.mes.m], '', `o mês mais forte, com ${o.mes.n} dias de treino`]); if(o.dia) L.push([SEM[o.dia.d], '', `o dia preferido: ${o.dia.n} treinos`]);
      L.forEach((l, n) => { const y = 440 + n*225, em = .35 + n*.45, s = l[0][0].toUpperCase() + l[0].slice(1); g.globalAlpha = fase(tc, em, em + .5)*fora; g.fillStyle = 'rgba(255,196,92,.95)'; barra(X, y - 88, 8, 160*fase(tc, em, em + .6), 4); g.globalAlpha = 1; const px = larg(s, 118, 900, 1, l[1] ? 260 : 860); txt(s, X + 40, y, px, { p:900, num:1, em }); if(l[1]){ fonte(px, 900, 1); const lx = mede(g, s)/u; txt(l[1], X + 62 + lx, y, 62, { p:700, em:em + .1 }); } txt(l[2], X + 40, y + 64, 42, { p:500, em:em + .2, o:.92, max:860 }); });
    }
    if(c.k === 'cartas'){
      const N = o.cartas.length, C = (o.imgs || []), m = C.length; txt('E ganhou', X, 270, 58, { em:.1 }); const s = String(N); txt(s, X, 455, 210, { p:900, num:1, em:.2 }); fonte(210, 900, 1); const lx = mede(g, s)/u; txt(N === 1 ? 'conquista' : 'conquistas', X + lx + 28, 455, 70, { p:700, em:.3 });
      C.forEach((im, k) => { const a = fase(tc, .5 + k*.16, 1.25 + k*.16), q = k - (m - 1)/2, w = m > 3 ? 400 : 450, h = w*1.4; g.save(); g.globalAlpha = lim(a*1.6)*fora; g.translate((540 + q*(m > 3 ? 132 : 190)*a)*u, (900 + Math.abs(q)*Math.abs(q)*16 + (1 - a)*260)*u); g.rotate(q*.10*a); const e = w*im.width/420; g.drawImage(im, -e/2*u, -h*im.height/588/2*u, e*u, h*im.height/588*u); g.restore(); });
    }
    if(c.k === 'fim'){
      txt(o.nome ? `${o.nome} em ${o.ano}` : `O meu ${o.ano}`, X, 330, 92, { p:800, em:.1, max:LG }); txt(o.desdeTxt || 'de janeiro a dezembro', X, 396, 42, { p:500, em:.2, o:.88 });
      const h = o.min/60, L = [[nb(o.nDias), o.nDias === 1 ? 'dia de treino' : 'dias de treino'], h >= 1 && [nb(h), Math.round(h) === 1 ? 'hora em movimento' : 'horas em movimento'], o.vol >= 500 && (o.vol >= 1e6 ? [nb(o.vol/1000), 'toneladas levantadas'] : [nb(o.vol), 'quilos levantados']), o.kmTot >= 1 && [nb(o.kmTot, o.kmTot < 100 ? 1 : 0), 'km percorridos'], o.semanas > 1 && [nb(o.semanas), 'semanas seguidas'], o.cartas.length > 0 && [nb(o.cartas.length), o.cartas.length === 1 ? 'conquista' : 'conquistas']].filter(Boolean);
      L.forEach((l, n) => { const x = X + (n % 2)*475, y = 610 + (n >> 1)*240, em = .35 + n*.13; g.globalAlpha = fase(tc, em, em + .5)*fora*.5; g.fillStyle = '#fff'; barra(x, y - 150, 430, 2.5, 1); g.globalAlpha = 1; txt(l[0], x, y, 128, { p:900, num:1, em, max:425, c:n === 0 ? '#ffd27a' : '#fff' }); txt(l[1], x, y + 52, 38, { p:500, em:em + .08, o:.94, max:430 }); });
      txt(`Que venha ${o.ano + 1}.`, X, 610 + Math.ceil(L.length/2)*240 - 30, 58, { p:700, em:1.5 });
    }
    // marca
    const mk = c.k === 'abre' ? fase(tc, .2, .9) : 1; g.globalAlpha = mk*.96; fonte(34, 800); g.fillStyle = '#fff'; g.textAlign = 'left'; try{ g.letterSpacing = 6*u + 'px'; }catch(e){} if(window.mt3619Marca) window.mt3619Marca(g, X*u, 118*u, 60*u, '#fff'); g.fillText('METATREINO', (X + 82)*u, 154*u); try{ g.letterSpacing = '0px'; }catch(e){} if(fim){ fonte(34, 600); g.textAlign = 'right'; g.fillText('metatreino.app', (X + LG)*u, 154*u); } g.globalAlpha = 1; g.textAlign = 'left';
  }

  // ---------- junta os dados desta conta ----------
  async function prepara(ano){
    if(typeof arqTemArquivo === 'function' && arqTemArquivo() && !_arqCarregado()) await arqCarregar();
    const T = new Set(state.trophies || []), DT = state.trophyDates || {}, C = [...T].filter(id => window.MT_CARTAS && MT_CARTAS[id] && +DT[id]).map(id => ({ id, at:+DT[id] }));
    const o = contas(arqDados(), ano, { cartas:C, tempo:x => { try{ return exUsaTempo(x); }catch(e){ return false; } } }); try{ o.nome = _mtsPrimeiroNome() || ''; }catch(e){ o.nome = ''; }
    if(o.cresce) o.cresce.nome = _evNome(o.cresce.ex); const d = new Date(o.desde || 0); if(o.desde && (d.getMonth() > 0 || d.getDate() > 20)) o.desdeTxt = `desde ${d.getDate() === 1 ? '1º' : d.getDate()} de ${MESES[d.getMonth()]}`;
    const PR = ['lendaria', 'epica', 'secreta', 'rara', 'incomum', 'comum'], es = o.cartas.slice().sort((a, b) => PR.indexOf(MT_CARTAS[a.id][0]) - PR.indexOf(MT_CARTAS[b.id][0])).slice(0, 5); o.imgs = (await Promise.all(es.map(c => mtCartaImagem(c.id, 420).catch(() => null)))).filter(Boolean).reverse().map(im => { const M = 40, c = document.createElement('canvas'); c.width = im.width + M*2; c.height = im.height + M*2; const x = c.getContext('2d'); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 30; x.shadowOffsetY = 10; x.drawImage(im, M, M); return c; }); return o; }

  // ---------- tela ----------
  let P = null;
  const st = document.createElement('style'); st.id = 'rc3662-retro'; st.textContent = `
.mt62-r{position:fixed;inset:0;z-index:100060;background:#04071a;display:flex;flex-direction:column;align-items:center;opacity:0;transition:opacity .3s;touch-action:manipulation;user-select:none;-webkit-user-select:none}.mt62-r.on{opacity:1}
.mt62-r .pal{position:relative;flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}.mt62-r canvas{display:block;max-width:100%;max-height:100%;aspect-ratio:9/16}
.mt62-r .bars{position:absolute;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:4px;width:calc(100% - 24px);max-width:520px}.mt62-r .bars i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.3);overflow:hidden}.mt62-r .bars i::after{content:'';display:block;height:100%;width:calc(var(--p,0)*100%);background:#fff}
.mt62-r .x{position:absolute;top:calc(16px + env(safe-area-inset-top));right:8px;width:48px;height:48px;border:0;background:none;color:#fff;display:grid;place-items:center;z-index:3}.mt62-r .x svg{width:26px;height:26px;stroke:#fff;stroke-width:2.2;fill:none;stroke-linecap:round;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.mt62-r .z{position:absolute;top:70px;bottom:0;width:34%;border:0;background:none;padding:0}.mt62-r .z.a{left:0}.mt62-r .z.d{right:0;width:66%}
.mt62-r .pe{width:100%;max-width:520px;padding:10px 16px calc(12px + env(safe-area-inset-bottom));display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#04071a}.mt62-r .pe .btn{min-height:50px;margin:0}.mt62-r .pe .so{grid-column:1/-1}.mt62-r .pe p{grid-column:1/-1;margin:0;font-size:13px;line-height:1.4;color:rgba(235,240,255,.82);text-align:center}
.mt62-r .prog{grid-column:1/-1;height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}.mt62-r .prog i{display:block;height:100%;width:0;background:#f5a22a}
.mt62-cd{position:relative;display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:0;border-radius:20px;padding:16px 18px;margin:0 0 14px;color:#fff;font:inherit;min-height:92px;overflow:hidden;background:#0a1230 url('./cena/vale-ceu2-noite.webp') center 30%/cover}.mt62-cd::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,8,26,.72),rgba(4,8,26,.25))}.mt62-cd>*{position:relative}.mt62-cd b{display:block;font-size:19px;line-height:1.2}.mt62-cd span span{display:block;font-size:14px;line-height:1.4;opacity:.92;margin-top:3px}.mt62-cd em{font:900 40px/1 Archivo,sans-serif;font-stretch:75%;color:#ffd27a}
#scr-perf .wrap>#mt62-prog{order:-25!important;grid-column:1/-1}
@media(max-width:360px){.mt62-cd{padding:14px;gap:10px}.mt62-cd em{font-size:30px}.mt62-cd b{font-size:17px}}`; document.head.appendChild(st);
  const XIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function fecha(){ if(!P) return; const o = P; P = null; o.vivo = 0; cancelAnimationFrame(o.raf); if(o.toc) o.toc.para(.25); if(o.rec) try{ o.rec.cancela(); }catch(e){} o.ov.classList.remove('on'); setTimeout(() => o.ov.remove(), 300); }
  async function abre(ano){
    ano = ano || anoDe() || new Date().getFullYear(); fecha(); const ov = document.createElement('div'); ov.className = 'sa-stage mt62-r'; ov.id = 'mt62-retro'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Retrospectiva de ' + ano); ov.style.cssText = 'position:fixed;inset:0';
    ov.innerHTML = `<div class="pal"><canvas width="1080" height="1920" role="img"></canvas><div class="bars"></div><button class="z a" aria-label="Voltar uma cena"></button><button class="z d" aria-label="Próxima cena"></button><button class="x" aria-label="Fechar">${XIS}</button></div><div class="pe"><p class="av" role="status">Juntando o seu ano…</p></div>`; document.body.appendChild(ov); if(window.mt62Voltar) mt62Voltar(); requestAnimationFrame(() => ov.classList.add('on'));
    const me = P = { ov, vivo:1, raf:0, t:0 }; ov.__parar = () => { if(P === me) fecha(); }; ov.querySelector('.x').onclick = fecha; const pe = ov.querySelector('.pe'), cv = ov.querySelector('canvas');
    let o; try{ o = await prepara(ano); }catch(e){ if(P !== me) return; pe.innerHTML = '<p>Os treinos com mais de 90 dias ficam na nuvem e não consegui buscá-los. Confira a internet e tente de novo.</p><button class="btn btn-ghost">Fechar</button><button class="btn btn-primary">Tentar de novo</button>'; pe.children[1].onclick = fecha; pe.children[2].onclick = () => abre(ano); return; }
    if(P !== me) return; if(dono() ? o.nDias < 3 : !tresMeses(o)){ pe.innerHTML = `<p>A retrospectiva aparece depois de 3 meses de treino. Em ${ano} ainda não deu esse tempo.</p><button class="btn btn-ghost so">Fechar</button>`; pe.children[1].onclick = fecha; return; }
    const R = roteiro(o); R.o = o; const F = await fundos(R, 1080, 1920); try{ await Promise.all([document.fonts.load('900 100px Archivo'), document.fonts.load('600 40px Outfit')]); }catch(e){} if(P !== me) return; Object.assign(me, { o, R, F });
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.min(1080, Math.round(Math.min(innerWidth, 520)*dpr)); cv.width = w; cv.height = Math.round(w*16/9); const g = cv.getContext('2d', { alpha:false }); me.F2 = {}; for(const k in F){ const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(F[k], 0, 0, c.width, c.height); me.F2[k] = c; }
    const bars = ov.querySelector('.bars'); bars.innerHTML = R.map(() => '<i></i>').join(''); cv.setAttribute('aria-label', fala(o)); const reduz = _saReduz(); me.t = reduz ? R.total : 0; let u = 0; me.segura = 0; const vb = [];
    // aquecimento: desenha uma amostra de cada cena antes de começar, para letras, medidas e imagens já estarem prontas. Sem isso a primeira vez de cada cena engasgava
    if(!reduz) for(const c of R) for(const q of [.35, .7, .95]){ quadro(g, cv.width, cv.height, c.t + c.d*q, o, R, me.F2); if(q === .7) await new Promise(r => setTimeout(r, 0)); if(P !== me) return; }
    const pinta = () => { quadro(g, cv.width, cv.height, me.t, o, R, me.F2); R.forEach((c, i) => { const v = lim((me.t - c.t)/c.d).toFixed(2); if(vb[i] !== v){ vb[i] = v; bars.children[i].style.setProperty('--p', v); } }); }; me.pinta = pinta;
    // a música acompanha: começa do ponto certo depois de pausar ou trocar de cena
    let pulou = 0; const som = () => { const q = me.toc; if(!q) return; if(!mt62Som.quer() || me.t >= R.total){ if(q.tocando && me.t < R.total) q.para(); return; } if(!q.tocando || pulou !== me.pulo){ pulou = me.pulo; q.toca(me.t); } }; me.pulo = 0;
    if(window.mt62Som && !reduz){ mt62Som.botao(ov.querySelector('.pal'), () => { me.pulo++; if(me.t >= R.total && mt62Som.quer()) me.t = 0; }); if(mt62Som.quer()) mt62Som.liga(); const pega = () => mt62Som.retro(R).then(b => { if(P === me) me.toc = mt62Som.tocador(b); }).catch(() => {}); if(mt62Som.quer()) await Promise.race([pega(), new Promise(r => setTimeout(r, 2500))]); else ov.querySelector('.mt62-som').addEventListener('click', pega, { once:true }); if(P !== me) return; }
    let feito = 0; const f = n => { if(!me.vivo || !ov.isConnected) return; me.raf = requestAnimationFrame(f); if(n - feito < 15) return; feito = n;   // no máximo 60 desenhos por segundo, também nas telas de 120 Hz
      if(!document.hidden && !me.segura && !me.rec){ const d = u ? Math.min(1, (n - u)/1000) : 0; if(me.t < R.total){ me.t = Math.min(R.total, me.t + d); pinta(); som(); } else if(me.toc) som(); } else if(me.toc && me.toc.tocando) me.toc.para(); u = n; }; pinta(); me.raf = requestAnimationFrame(f);
    const vai = s => { if(me.rec) return; const i = R.findIndex((c, k) => me.t < c.t + c.d || k === R.length - 1), k = Math.max(0, Math.min(R.length - 1, i + (s < 0 && me.t - R[i].t > 1.2 ? 0 : s))); me.t = s > 0 && i === R.length - 1 ? R.total : R[k].t + (reduz ? R[k].d - .5 : 0); me.pulo++; pinta(); }; me.vai = vai;
    [['.z.a', -1], ['.z.d', 1]].forEach(([q, s]) => { const b = ov.querySelector(q); let t0 = 0; b.addEventListener('pointerdown', () => { t0 = performance.now(); me.segura = 1; }); const sol = () => { me.segura = 0; }; b.addEventListener('pointerup', sol); b.addEventListener('pointercancel', sol); b.addEventListener('pointerleave', sol); b.addEventListener('contextmenu', e => e.preventDefault()); b.onclick = () => { if(t0 && performance.now() - t0 > 320){ t0 = 0; return; } t0 = 0; vai(s); }; });
    acoes(me); }
  const fala = o => [`Retrospectiva de ${o.ano}`, `${o.nDias} dias de treino`, o.vol >= 500 && `${nb(o.vol)} quilos levantados`, o.kmTot >= 1 && `${nb(o.kmTot, 1)} quilômetros`, o.semanas > 1 && `${o.semanas} semanas seguidas`, o.cartas.length && `${o.cartas.length} conquistas`].filter(Boolean).join('. ');
  function acoes(me, aviso){ const pe = me.ov.querySelector('.pe'), fmt = saFormatoVideo(); pe.innerHTML = `${aviso ? `<p role="status">${aviso}</p>` : ''}<button class="btn btn-ghost">Imagem</button><button class="btn btn-primary">${fmt || window.VideoEncoder ? 'Criar vídeo' : 'Ver de novo'}</button>`; const [a, b] = pe.querySelectorAll('.btn');
    a.onclick = async () => { a.disabled = true; const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; quadro(cv.getContext('2d'), 1080, 1920, me.R.total, me.o, me.R, me.F); cv.toBlob(async x => { const r = await saCompartilharArquivo(x, `metatreino-${me.o.ano}.png`, ''); a.disabled = false; if(r === 'baixado') toast('Imagem salva nos seus downloads.'); }, 'image/png'); };
    b.onclick = async () => { const p = window.mt62Video ? await mt62Video.pode().catch(() => null) : null; if(p) return p.a ? escolhe(me) : monta(me, 0); fmt ? grava(me, fmt) : (me.t = 0); }; }
  function escolhe(me){ const pe = me.ov.querySelector('.pe'); pe.innerHTML = '<p role="status">Como você quer o vídeo?</p><button class="btn btn-ghost">Com som</button><button class="btn btn-primary">Sem som</button>'; const [a, b] = pe.querySelectorAll('.btn'); a.onclick = () => monta(me, 1); b.onclick = () => monta(me, 0); }
  // quadro a quadro: não depende da velocidade do celular, então o vídeo não trava
  async function monta(me, com){ const pe = me.ov.querySelector('.pe'); pe.innerHTML = '<p role="status">Montando o vídeo. <b>0%</b>. Deixe esta tela aberta.</p><div class="prog"><i></i></div><button class="btn btn-ghost so">Cancelar</button>'; const bar = pe.querySelector('.prog i'), nu = pe.querySelector('b'), ctl = me.rec = { off:0, cancela(){ this.off = 1; } }; pe.querySelector('.btn').onclick = () => ctl.cancela(); if(me.toc) me.toc.para(); try{ requestWakeLock && requestWakeLock(); }catch(e){}
    let r = null, mudo = '', s = null; if(com) try{ s = await mt62Som.retro(me.R); }catch(e){ mudo = ' Não consegui baixar a música: confira a internet.'; }
    // se o aparelho falhar ao codificar o som, sai sem som; se falhar o vídeo, tenta o gravador antigo
    for(const som of s ? [s, null] : [null]){ if(ctl.off || r) break; try{ r = await mt62Video.cria({ dur:me.R.total + 1.2, som, ctl, desenha:(g, W, H, t) => quadro(g, W, H, Math.min(t, me.R.total), me.o, me.R, me.F), anda:v => { bar.style.width = (v*100).toFixed(1) + '%'; nu.textContent = Math.round(v*100) + '%'; } }); if(s && !som && r) mudo = ' Este aparelho não conseguiu juntar a música.'; }catch(e){ console.log('retrospectiva:', e); } }
    try{ releaseWakeLock && releaseWakeLock(); }catch(e){} me.rec = null; if(!me.vivo) return; me.t = me.R.total; me.pinta(); if(ctl.off) return acoes(me); if(!r){ const fmt = saFormatoVideo(); return fmt ? grava(me, fmt) : acoes(me, 'Não consegui montar o vídeo neste aparelho. Use a imagem.'); } pronto(me, r.blob, 'mp4', r.som, mudo); }
  function pronto(me, blob, ext, som, mudo){ me.blob = blob; const pe = me.ov.querySelector('.pe'), nome = `metatreino-${me.o.ano}.${ext}`; pe.innerHTML = `<p role="status">Vídeo pronto: ${Math.round(me.R.total + 1)} segundos, ${nb(blob.size/1048576, 1)} MB, ${som ? 'com som' : 'sem som'}.${mudo || ''}${ext === 'mp4' ? '' : ' Este navegador grava em WebM, que alguns apps não aceitam. Se não abrir, use a imagem.'}</p><button class="btn btn-ghost">Voltar</button><button class="btn btn-primary">Compartilhar</button>`; const [a, b] = pe.querySelectorAll('.btn'); a.onclick = () => acoes(me); b.onclick = async () => { const r = await saCompartilharArquivo(blob, nome, ''); if(r === 'baixado') toast('Vídeo salvo nos seus downloads.'); }; }
  async function grava(me, fmt){ const pe = me.ov.querySelector('.pe'); pe.innerHTML = `<p role="status">Criando o vídeo. Leva uns ${Math.ceil(me.R.total)} segundos: deixe esta tela aberta.</p><div class="prog"><i></i></div><button class="btn btn-ghost so">Cancelar</button>`; const bar = pe.querySelector('.prog i'), ctl = me.rec = { off:0, cancela(){ this.off = 1; } }; pe.querySelector('.btn').onclick = () => ctl.cancela(); try{ requestWakeLock && requestWakeLock(); }catch(e){}
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'sa-rec-canvas'; document.body.appendChild(cv); const g = cv.getContext('2d'); let blob = null, rec = null, stream = null, oculto = 0; const vis = () => { if(document.hidden) oculto = 1; }; document.addEventListener('visibilitychange', vis);
    try{ quadro(g, W, H, 0, me.o, me.R, me.F); stream = cv.captureStream(30); rec = new MediaRecorder(stream, { mimeType:fmt.mime, videoBitsPerSecond:4500000 }); const L = []; rec.ondataavailable = e => { if(e.data && e.data.size) L.push(e.data); }; const pronto = new Promise(r => { rec.onstop = r; }); rec.start(500); const t0 = performance.now(), T = me.R.total + .4;
      await new Promise(r => { let u = 0; const f = n => { const t = (performance.now() - t0)/1000; if(ctl.off || oculto || !me.vivo || t >= T) return r(); if(n - u >= 28){ u = n; quadro(g, W, H, Math.min(t, me.R.total), me.o, me.R, me.F); bar.style.width = (t/T*100).toFixed(1) + '%'; me.t = Math.min(t, me.R.total); me.pinta(); } requestAnimationFrame(f); }; requestAnimationFrame(f); }); rec.stop(); await pronto; blob = new Blob(L, { type:fmt.mime.split(';')[0] }); }catch(e){ console.log('retrospectiva:', e); }
    document.removeEventListener('visibilitychange', vis); if(stream) stream.getTracks().forEach(x => x.stop()); cv.remove(); try{ releaseWakeLock && releaseWakeLock(); }catch(e){} me.rec = null; if(!me.vivo) return; me.t = me.R.total; me.pinta();
    if(ctl.off) return acoes(me); if(oculto) return acoes(me, 'O vídeo parou porque o app saiu da tela. Toque em Criar vídeo de novo.'); if(!blob || !blob.size) return acoes(me, 'Este navegador não conseguiu gravar o vídeo. Use a imagem.');
    pronto(me, blob, fmt.ext, 0); }

  // ---------- entrada: Início e Progresso ----------
  const dono = () => { try{ return !!ehDonoDoApp(); }catch(e){ return false; } };
  // 3 meses de treino: treinos em 3 meses diferentes do ano e 90 dias entre o primeiro e hoje (ou 31/12)
  const tresMeses = (o, ate) => o.porMes.filter(x => x).length >= 3 && Math.min(ate || Date.now(), new Date(o.ano + 1, 0, 1).getTime()) - o.desde >= 90*DIA;
  const temAno = a => { const i = new Date(a, 0, 1).getTime(), f = new Date(a + 1, 0, 1).getTime(), D = new Set(), M = new Set(); let pr = Infinity; try{ ['lift', 'run'].forEach(m => (((state.modules || {})[m] || {}).history || []).forEach(x => { if(x && x.at >= i && x.at < f) { D.add(chaveD(x.at)); M.add(new Date(x.at).getMonth()); pr = Math.min(pr, +x.at); } })); if(dono() && D.size >= 3) return true; if((state.arquivo && state.arquivo.docs || []).some(d => d.startsWith(a + '-'))) return M.size >= 2; }catch(e){} return M.size >= 3 && Math.min(Date.now(), f) - pr >= 90*DIA; };   // com arquivo no ano, há treino de mais de 90 dias; a conta exata é feita ao abrir
  // RC 36.67. A retrospectiva reúne todas as modalidades em Desempenho.
  function cartao(){
    const w = document.querySelector('#scr-perf .wrap');
    if(!w) return;
    const a=anoDe(), atual=$('mt62-prog');
    if(!a || !state.user || !temAno(a)){ atual?.remove(); return; }
    const el=atual || document.createElement('div');
    if(el.dataset.a !== String(a)){
      el.id='mt62-prog'; el.dataset.a=String(a);
      el.innerHTML=`<button type="button" class="mt62-cd" onclick="mt62Ano(${a})"><em>${a}</em><span><b>Retrospectiva do ano</b><span>Veja seus treinos em vídeo e compartilhe.</span></span></button>`;
    }
    const ancora=$('perf-empty');
    if(!el.isConnected) w.insertBefore(el,ancora?.parentNode===w ? ancora : w.firstChild);
  }
  window.mt62Ano = a => abre(a);
  mtGancho('renderPerf', { depois:cartao });
  mtGancho('goTab', { depois(tab){ if(tab==='perf' && !$('mt62-prog')) cartao(); } });
  window.MT3662R = { tresMeses, temAno, contas, roteiro, anoDe, quadro, prepara, fundos, eu:() => P };
})();
