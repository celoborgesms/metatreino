// RC 36 (Etapa 2) — núcleo puro: pausa, retomada, corte de faltas e notificações.
const M = require('../fonte/app-plus/9999999-rc36-a-nucleo.js');
let ok = 0, falhas = 0;
function t(nome, cond, extra){ if(cond) ok++; else { falhas++; console.log('FALHOU:', nome, extra === undefined ? '' : JSON.stringify(extra)); } }
const D = 86400000;
const dom = new Date(2026, 11, 20, 10, 0).getTime();       // domingo 20/12/2026
const dia = (base, n, h) => base + n * D + (h || 0) * 3600e3;
// rotina seg/qua/sex por 5 semanas até sexta 27/11
function rotina(fim, semanas){ const out = []; let d = new Date(fim); for(let i = 0; i < semanas * 7; i++){ const x = new Date(fim - i * D); const w = x.getDay(); if(w === 1 || w === 3 || w === 5) out.push(x.getTime()); } return out; }

// ---- intervalo esperado e limiar ----
t('seg/qua/sex → intervalo 3', M.intervaloEsperado([1, 3, 5]) === 3);
t('ter/sáb → intervalo 4', M.intervaloEsperado([2, 6]) === 4);
t('um dia por semana → 7', M.intervaloEsperado([6]) === 7);
t('limiar mínimo 4 dias', M.limiarPausa(1) === 4);
t('limiar acompanha o intervalo normal (seg/qua/sex = 5)', M.limiarPausa(3) === 5);

// ---- pausa ----
const sexta18 = new Date(2026, 11, 18, 18).getTime();
const normal = M.pausaInfo({ datas: rotina(sexta18, 5), agora: dom, diasPlano: [1, 3, 5] });
t('treinou sexta, hoje domingo: sem pausa', normal.faixa === 'nenhuma', normal);

const ter15 = new Date(2026, 11, 15, 18).getTime();
const curta = M.pausaInfo({ datas: rotina(ter15 - D, 5).concat([ter15]), agora: dom, diasPlano: [1, 3, 5] });
t('5 dias sem treinar com rotina: pausa curta', curta.faixa === 'curta' && curta.emPausa && curta.dias === 5, curta);
t('pausa curta não reduz carga', curta.pct === 100 && !curta.menosSeries);

const sex27 = new Date(2026, 10, 27, 18).getTime();
const longa = M.pausaInfo({ datas: rotina(sex27, 6), agora: dom, diasPlano: [1, 3, 5], nivel: 'intermediario' });
t('23 dias: prolongada', longa.faixa === 'prolongada' && longa.dias === 23, longa);
t('prolongada: 55–80% e uma série a menos', longa.pct >= 55 && longa.pct <= 80 && longa.menosSeries, longa);

const dez8 = new Date(2026, 11, 8, 18).getTime();
const inter = M.pausaInfo({ datas: rotina(dez8, 6), agora: dom, diasPlano: [1, 3, 5], nivel: 'iniciante' });
t('12 dias: intermediária', inter.faixa === 'intermediaria', inter);
t('intermediária 12 dias para iniciante: 85% (RC 29.1 menos 5)', inter.pct === 85, inter.pct);

const semBase = M.pausaInfo({ datas: [new Date(2026, 10, 2).getTime()], agora: dom, diasPlano: [1, 3, 5] });
t('um treino isolado e muito antigo: sem base (não é retomada)', semBase.faixa === 'sem-base', semBase);
t('sem histórico', M.pausaInfo({ datas: [], agora: dom }).faixa === 'sem-historico');

// voltou ontem (sábado) depois de 12 dias
const sab19 = new Date(2026, 11, 19, 9).getTime();
const voltou = M.pausaInfo({ datas: rotina(dez8, 6).concat([sab19]), agora: dom, diasPlano: [1, 3, 5] });
t('voltou depois de 11 dias: intermediária, semana 1', voltou.voltou && voltou.faixa === 'intermediaria' && voltou.semana === 1 && !voltou.encerrada, voltou);

// curta encerra depois da primeira sessão de volta
const curtaVolta = M.pausaInfo({ datas: rotina(ter15 - D, 5).concat([ter15, sab19]), agora: dom, diasPlano: [1, 3, 5] });
t('pausa curta encerrada depois da primeira sessão', curtaVolta.faixa === 'nenhuma' || curtaVolta.encerrada, curtaVolta);

// corredor de 1x por semana: 7 dias não é pausa
const sab12 = new Date(2026, 11, 12, 7).getTime();
const corredor = M.pausaInfo({ datas: [sab12 - 14 * D, sab12 - 7 * D, sab12], agora: new Date(2026, 11, 19, 20).getTime(), diasPlano: [6] });
t('rotina semanal: 7 dias não é pausa', corredor.faixa === 'nenhuma', corredor);

// ---- corte de faltas ----
t('em pausa: nenhuma falta conta até hoje', M.cortePausa(curta, dom) === M.dia0(dom) + D);
t('voltou nesta semana: conta só a partir da volta', M.cortePausa(voltou, dom) === M.dia0(sab19));
t('sem pausa: sem corte', M.cortePausa(normal, dom) === 0);

// ---- plano de retomada ----
const treinos = [{ nome: 'Treino A', dia: 1, exs: [
  { nome: 'Supino', series: 4, reps: '8-10', tipo: 'carga', ultimo: { kg: 60 } },
  { nome: 'Prancha', series: 3, reps: '30s', tipo: 'tempo' },
  { nome: 'Barra fixa', series: 3, reps: '6-8', tipo: 'reps' },
  { nome: 'Crucifixo', series: 3, reps: '12', tipo: 'carga' } ] }];
const pl = M.planoRetomada(longa, treinos);
t('plano prolongado tem 2 semanas + depois', pl.etapas.length === 3, pl.etapas);
const sup = pl.treinos[0].exs[0];
t('carga reduzida e arredondada', /kg$/.test(sup.carga) && parseFloat(sup.carga) < 60 && parseFloat(sup.carga) % 2.5 === 0, sup);
t('uma série a menos (4 → 3)', sup.series === 3, sup);
t('exercício sem carga anterior: leve, pela técnica', pl.treinos[0].exs[3].carga === 'leve, pela técnica');
const pc = M.planoRetomada(curta, treinos);
t('curta: mesma carga, mesmas séries', pc.treinos[0].exs[0].carga === '60 kg' && pc.treinos[0].exs[0].series === 4, pc.treinos[0].exs[0]);
t('curta: texto diz que não reduz', /Não é preciso reduzir/.test(pc.resumo));
t('sem pausa: plano diz que está em dia', M.planoRetomada(normal, treinos).titulo === 'Sem pausa para retomar');
t('plano diz que não precisa repor treinos', /não precisa repor/.test(pl.resumo));

// ---- notificações ----
const fatos = M.fatosDe({ agora: dom,
  faltas: [{ mod: 'lift', k: 'C', nome: 'Treino C', dia: new Date(2026, 11, 18).getTime() }],
  conquistas: [{ k: 'streak7', nome: '7 dias seguidos', em: dom - 3600e3 }],
  comunidade: { novas: 2, total: 9 },
  semanas: [{ mod: 'lift', ini: M.inicioSemana(dom) - 7 * D, feitos: 1, planejados: 3, passada: true }] });
t('falta vira fato com dia da semana', fatos.some(f => f.c.startsWith('falta:lift:') && /sexta/.test(f.tx)), fatos);
t('frequência baixa vira fato', fatos.some(f => f.c.startsWith('freq:lift:')));
t('conquista vira fato', fatos.some(f => f.c === 'cq:streak7'));
let r = M.mesclar(null, fatos, dom);
t('registro começa com 4 não lidas', M.naoLidas(r.reg) === 4 && r.novos.length === 4, r.reg);
const r2 = M.mesclar(r.reg, M.fatosDe({ agora: dom + 3600e3, faltas: [{ mod: 'lift', k: 'C', nome: 'Treino C', dia: new Date(2026, 11, 18).getTime() }] }), dom + 3600e3);
t('mesmo fato não repete', r2.novos.length === 0 && r2.reg.itens.length === 4);
const lida = M.marcarLida(r2.reg, 'cq:streak7');
t('marcar uma como lida', M.naoLidas(lida) === 3);
const r3 = M.mesclar(lida, [], dom, ['cq:streak7', r.reg.itens.find(x => x.c.startsWith('falta')).c]);
t('resolvidos viram lidos', M.naoLidas(r3.reg) === 2);
const falta = r.reg.itens.find(x => x.c.startsWith('falta'));
t('falta resolvida quando o treino C da semana é registrado depois', M.faltaResolvida(falta, [{ id: 'C', at: new Date(2026, 11, 19, 9).getTime() }]));
t('falta continua sem registro', !M.faltaResolvida(falta, [{ id: 'A', at: new Date(2026, 11, 14, 9).getTime() }]));
const velho = M.mesclar({ itens: [{ c: 'x', em: dom - 60 * D, lida: true }] }, [], dom);
t('poda por idade (45 dias)', velho.reg.itens.length === 0);
const muitos = M.mesclar(null, Array.from({ length: 80 }, (_, i) => ({ c: 'f' + i, em: dom - i * 1000 })), dom);
t('limite de 60 itens', muitos.reg.itens.length === 60);
const fut = M.mesclar(null, [{ c: 'futuro', em: dom + 5 * D }], dom);
t('fato não fica no futuro', fut.reg.itens[0].em <= dom);
const g = M.agrupar(M.marcarLida(r.reg, null), dom);
t('agrupar: todas lidas saem de não lidas', g.naoLidas.length === 0 && g.hoje.length + g.semana.length + g.antes.length === 4);
t('pausa em andamento vira fato com plano', M.fatosDe({ agora: dom, pausas: [{ mod: 'lift', info: curta }] })[0].d === 'retomada');
t('semana sem planejamento não gera frequência', M.fatosDe({ semanas: [{ mod: 'lift', ini: 1, feitos: 0, planejados: 1, passada: true }] }).length === 0);
t('conta nova sem nada: nenhum fato', M.fatosDe({ agora: dom }).length === 0);

console.log(`RC36 núcleo: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
