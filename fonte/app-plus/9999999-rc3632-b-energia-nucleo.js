// =====================================================================
// RC 36.32 — ENERGIA AO LONGO DO DIA: núcleo puro (Node).
// Teste: testes/rc3632-recuperacao-energia.test.js.
//
// O que é: uma PREVISÃO de disposição pelo horário da própria pessoa. Não mede nada e não entra na nota de recuperação.
//  • começa num nível que depende do sono (sem registro, um nível comum, e a tela diz isso);
//  • cai com as horas acordado, com a baixa do começo da tarde e uma leve melhora no fim da tarde — tudo contado a partir
//    da hora em que a PESSOA acorda (quem trabalha à noite tem a curva dela), nunca do relógio;
//  • treino registrado hoje derruba na hora e devolve parte em algumas horas;
//  • RC 36.37: depois de noite ruim começa mais baixo (antes, 4 h de sono ainda davam 50 de 100);
//  • RC 36.38: a carga dos treinos dos últimos dias também conta no começo do dia; treino sem duração conta pelas séries;
//  • RC 36.38: APRENDE com a pessoa. Cada resposta de "Como está sua energia agora?" é comparada com o que a conta previa. Com 7
//    dias respondidos, três ajustes pessoais entram sozinhos: nível do dia, velocidade da queda e peso do treino. Substitui o número
//    do relógio (saiu: exigia dois toques, cada marca tem uma escala e ele não sabe da musculação);
//  • cochilo registrado sobe um pouco na hora em que a pessoa acorda dele (RC 36.37);
//  • "Como você está agora?" corrige a curva, e a correção vai perdendo força ao longo do dia.
// Sem os horários de acordar e dormir não há curva: o app pergunta, não supõe. Não separa pessoas por idade ou sexo.
// =====================================================================
const MT36E = (function(){
  const H = 3600000, DIA = 24 * H;
  const FAIXAS = [[65, 'alta', 'Alta'], [42, 'boa', 'Boa'], [24, 'media', 'Caindo'], [0, 'baixa', 'Baixa']];
  const SENTE = { 1:20, 2:48, 3:80 };   // baixa, média, alta
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = (x, m, d) => Math.exp(-((x - m) * (x - m)) / (2 * d * d));
  function minuto(hhmm){ const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '')); if(!m || +m[1] > 23 || +m[2] > 59) return null; return +m[1] * 60 + +m[2]; }
  function hhmm(min){ const m = ((Math.round(min) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  // mediana de horários em círculo (23:50 e 00:10 dão 00:00, não meio-dia)
  function medianaHora(L){
    if(!L.length) return null;
    const ang = L.map(m => m / 1440 * 2 * Math.PI), c = Math.atan2(ang.reduce((t, a) => t + Math.sin(a), 0), ang.reduce((t, a) => t + Math.cos(a), 0)) / (2 * Math.PI) * 1440;
    const d = L.map(m => ((m - c + 720) % 1440 + 1440) % 1440 - 720).sort((a, b) => a - b), n = d.length;
    return (((n % 2 ? d[n >> 1] : (d[n / 2 - 1] + d[n / 2]) / 2) + c) % 1440 + 1440) % 1440;
  }
  // horários da pessoa: o que ela definiu; senão, o costume das últimas noites (3+). O "acordou" de hoje vale para hoje.
  function rotina(ck, manual, agora, chaveDia){
    const ac = [], dr = [];
    for(let i = 0; i < 14; i++){ const s = ((ck || {})[chaveDia(agora - i * DIA)] || {}).sono || {}; const a = minuto(s.levantou), d = minuto(s.deitou); if(a != null) ac.push(a); if(d != null) dr.push(d); }
    const m = manual || {}, hoje = minuto((((ck || {})[chaveDia(agora)] || {}).sono || {}).levantou);
    const acorda = minuto(m.a) != null ? minuto(m.a) : ac.length >= 3 ? medianaHora(ac) : null;
    const dorme = minuto(m.d) != null ? minuto(m.d) : dr.length >= 3 ? medianaHora(dr) : null;
    if(dorme == null || (acorda == null && hoje == null)) return null;
    return { acorda: hoje != null ? hoje : acorda, dorme, origem: minuto(m.a) != null && minuto(m.d) != null ? 'definida' : 'costume', acordouHoje: hoje != null };
  }
  function base(x, ini){ return ini * (1 - 0.8 * Math.pow(clamp(x, 0, 1.3), 1.15) - 0.07 * gauss(x, 0.48, 0.07) + 0.06 * gauss(x, 0.7, 0.07)); }
  // ---- aprender com a pessoa ----
  // resposta certa é uma faixa, não um número: dentro dela a conta acertou; fora, o erro é a distância até a borda (e um pouco para dentro)
  const BANDA = { 1:[4, 34], 2:[35, 62], 3:[63, 98] }, PRECISA = 7;
  const erro = (v, p) => { const b = BANDA[v]; return p < b[0] ? b[0] - p + 4 : p > b[1] ? b[1] - p - 4 : 0; };
  // L = [{ t, v:1..3, p (previsto sem ajuste), x (parte do dia 0–1), q (peso do treino naquela hora) }]
  // três efeitos: nível (some ao longo do dia), queda (cresce ao longo do dia) e treino. Regressão com freio: poucas respostas mudam pouco.
  const efeitos = (x, q) => [1 - 0.8 * clamp(x, 0, 1), clamp(x, 0, 1), -q / 10];
  function aprende(L, agora){
    const S = (L || []).filter(e => e && BANDA[e.v] && isFinite(e.p) && isFinite(e.x) && e.t <= agora && e.t > agora - 45 * DIA).sort((a, b) => a.t - b.t).slice(-28);
    const out = { n: S.length, precisa: PRECISA, pronto: S.length >= PRECISA, w:[0, 0, 0], ultima: S.length ? S[S.length - 1].t : 0, antes: 0, depois: 0, de: Math.min(S.length, 7) };
    if(!out.pronto) return out;
    let w = [0, 0, 0]; const F = S.map(e => efeitos(e.x, +e.q || 0)), g = S.map((e, i) => Math.pow(0.96, S.length - 1 - i)), freio = [0.6, 0.6, 1.2], LIM = [[-30, 25], [-25, 20], [-8, 12]];
    const pred = (i, z) => S[i].p + F[i].reduce((a, f, k) => a + f * z[k], 0);
    for(let volta = 0; volta < 25; volta++){
      const y = S.map((e, i) => { const p = pred(i, w); return p + erro(e.v, p) - e.p; }), A = [0, 1, 2].map(a => [0, 1, 2].map(b => F.reduce((t, f, i) => t + g[i] * f[a] * f[b], a === b ? freio[a] : 0)).concat(F.reduce((t, f, i) => t + g[i] * f[a] * y[i], 0)));
      for(let c = 0; c < 3; c++) for(let r = 0; r < 3; r++) if(r !== c){ const m = A[r][c] / A[c][c]; for(let k = c; k < 4; k++) A[r][k] -= m * A[c][k]; }
      w = A.map((l, i) => clamp(l[3] / l[i], LIM[i][0], LIM[i][1]));
    }
    const acertos = z => S.reduce((t, e, i) => t + (i >= S.length - 7 && !erro(e.v, clamp(pred(i, z), 4, 98)) ? 1 : 0), 0);
    out.antes = acertos([0, 0, 0]); out.depois = acertos(w); if(out.depois >= out.antes) out.w = w; else out.depois = out.antes;   // só muda se não piorar
    return out;
  }
  // o = { agora, rotina, sono:0–100|null, disp:0–100|null, mus:0–100|null (recuperação muscular), sessoes:[{at,min,rpe,series}], sente:{t,v:1..3}, cochilos:[{t (hora em que acordou dele),m}], respostas:[...] }
  function dia(o){
    const r = o.rotina; if(!r) return null;
    const d0 = new Date(o.agora); d0.setHours(0, 0, 0, 0);
    let W = d0.getTime() + r.acorda * 60000; if(o.agora < W) W -= DIA;   // ainda não acordou hoje: é a noite do dia anterior
    const T = clamp((((r.dorme - r.acorda) % 1440 + 1440) % 1440) * 60000, 8 * H, 22 * H), B = W + T;
    const pDisp = o.disp == null ? 0 : (100 - o.disp) * 0.15, pMus = o.mus == null ? 0 : clamp((100 - o.mus) * 0.12, 0, 10);
    const ini = clamp((o.sono == null ? 74 : 28 + 0.62 * o.sono) - pDisp - pMus, 22, 95);
    const treinos = (o.sessoes || []).map(s => s && { at:s.at, min: +s.min > 0 ? +s.min : clamp((+s.series || 0) * 3, 0, 90), rpe:+s.rpe }).filter(s => s && s.at >= W && s.at <= o.agora && s.min > 0).map(s => ({ at:s.at, de: Math.max(W, s.at - s.min * 60000), q: clamp(s.min / 60 * 13 * (s.rpe > 0 ? clamp(s.rpe / 7, 0.5, 1.4) : 1), 2, 22) }));
    const peso = t => treinos.reduce((a, s) => t >= s.at ? a + s.q * (0.5 + 0.5 * Math.exp(-(t - s.at) / (2 * H))) : t > s.de ? a + s.q * (t - s.de) / (s.at - s.de) : a, 0);   // o gasto acontece durante o treino, não de uma vez no fim
    // cochilo devolve um pouco (20 min ≈ 4, 1 h ≈ 9, no máximo 12) e o efeito passa em algumas horas
    const coc = (o.cochilos || []).filter(c => c && +c.m > 0 && c.t > W && c.t <= o.agora).slice(-3).map(c => ({ t:c.t, q: clamp(1.5 + c.m * 0.125, 2, 12) }));
    const sono = t => coc.reduce((a, c) => t >= c.t ? a + c.q * Math.exp(-(t - c.t) / (6 * H)) : a, 0);
    const parte = t => (t - W) / T, bruto = t => base(parte(t), ini) - peso(t) + sono(t);
    const ap = aprende(o.respostas, o.agora), pessoal = t => ap.pronto ? efeitos(parte(t), peso(t)).reduce((a, f, k) => a + f * ap.w[k], 0) : 0;
    const conta = t => clamp(bruto(t) + pessoal(t), 4, 98);
    const st = o.sente && SENTE[o.sente.v] && o.sente.t >= W && o.sente.t <= o.agora ? o.sente : null, dif = st ? SENTE[st.v] - conta(st.t) : 0;
    const em = t => clamp(conta(t) + (st && t >= st.t ? dif * Math.exp(-(t - st.t) / (5 * H)) : 0), 4, 98);
    const curva = []; for(let i = 0; i <= 96; i++) curva.push({ t: W + T * i / 96, v: em(W + T * i / 96) });
    const ag = Math.min(o.agora, B), fase = o.agora > B ? 'noite' : 'dia', v = Math.round(em(ag) / 5) * 5, f = FAIXAS.find(x => v >= x[0]);
    return { fase, v, faixa:{ k:f[1], rotulo:f[2] }, W, B, curva, ini: Math.round(ini), treinos: treinos.length, cochilos: coc.length, corrigida: !!st, semSono: o.sono == null, origem: r.origem, em, ap,
      registro: t => ({ p: Math.round(bruto(t) * 10) / 10, x: Math.round(clamp(parte(t), 0, 1) * 1000) / 1000, q: Math.round(peso(t) * 10) / 10 }),
      partes:{ treinoHoje: -Math.round(peso(ag)), treinosAntes: -Math.round(pMus), cochilo: Math.round(sono(ag)), pessoal: Math.round(pessoal(ag)) } };
  }
  return { FAIXAS, minuto, hhmm, medianaHora, rotina, aprende, dia };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT36E;
if(typeof window !== 'undefined') window.MT36E = MT36E;
