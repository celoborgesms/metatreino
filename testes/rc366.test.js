// RC 36.6 — testes Node: formatação única de números (MTFmt) e avisos curtos da central.
// Rodar: TZ=America/Manaus node testes/rc366.test.js
const path = require('path');
const F = require(path.join(__dirname, '..', 'fonte', 'app-plus', '9999999-rc36-0-formato.js'));
const M = require(path.join(__dirname, '..', 'fonte', 'app-plus', '9999999-rc36-a-nucleo.js'));
let ok = 0, falhas = 0;
function t(nome, cond, extra){ if(cond){ ok++; } else { falhas++; console.log('FALHA:', nome, extra !== undefined ? JSON.stringify(extra) : ''); } }

// ---------- o caso do print: 6 h 2.2999999999999545 min ----------
const soma = [52, 52.3, 61.2, 52, 52.3, 52, 40.4999999].reduce((a, b) => a + b, 0);
t('print do calendário: sem casas quebradas', !/\d\.\d/.test(F.dur(soma)), F.dur(soma));
t('6 h 2,3 min vira 6 h 2 min', F.dur(362.2999999999999545) === '6 h 2 min');
t('2 h 6 min', F.dur(126) === '2 h 6 min');
t('45 min', F.dur(45) === '45 min' && F.dur(45.4) === '45 min');
t('1 h 30 min', F.dur(90) === '1 h 30 min');
t('hora cheia sem "0 min"', F.dur(120) === '2 h');
t('arredonda para cima no limite', F.dur(119.6) === '2 h');
t('negativo ou vazio vira 0 min', F.dur(-3) === '0 min' && F.dur(null) === '0 min' && F.dur('x') === '0 min');
t('formato curto', F.dur(126, { curto:true }) === '2h06');
t('sono em horas decimais', F.horas(7.5) === '7 h 30 min' && F.horas(7 + 1 / 3) === '7 h 20 min');
t('segundos', F.seg(42) === '42 s' && F.seg(3720) === '1 h 2 min');
t('km com vírgula', F.km(5.2499) === '5,2 km' && F.km(10) === '10 km' && F.km(0.30000000000000004) === '0,3 km');
t('kg com vírgula', F.kg(62.5) === '62,5 kg' && F.kg(80) === '80 kg');
t('porcentagem inteira', F.pct(33.333) === '33%' && F.pct(74.6) === '75%');
t('milhar com ponto', F.num(1234.5, 1) === '1.234,5' && F.num(1000000) === '1.000.000');
t('detector de número quebrado', F.vazado('6 h 2.2999999999999545 min') && F.vazado('0.30000000000000004') && !F.vazado('5,2 km') && !F.vazado('1.234,5'));

// ---------- central única: avisos curtos que apontam para "Para você" ----------
const dom = new Date(2026, 11, 20, 11, 44).getTime(), D = 864e5;
const pausa = { emPausa:true, faixa:'curta', dias:5, inicioPausa: dom - 5 * D, esperado:3 };
const f1 = M.fatosDe({ agora: dom, pausas:[{ mod:'lift', info: pausa }] })[0];
t('pausa: aviso curto, sem repetir a recomendação inteira', f1.tx.length < 90 && /Para você/.test(f1.tx) && !/aquecimento|cargas/.test(f1.tx), f1.tx);
t('pausa: aponta para o cartão certo', f1.d === 'paravoce' && f1.m.card === 'pausa:lift:' + pausa.inicioPausa);
t('pausa: muda de faixa = aviso novo (chave inclui a faixa)', M.fatosDe({ agora: dom, pausas:[{ mod:'lift', info: Object.assign({}, pausa, { faixa:'intermediaria', dias:9 }) }] })[0].c !== f1.c);
const prop = M.fatosDe({ agora: dom, propostas:[{ id:'x1', titulo:'t', texto:'Proposta longa com detalhes do ajuste' }] })[0];
t('proposta: aviso curto que leva ao cartão', prop.d === 'paravoce' && prop.m.card === 'prop:x1' && !/detalhes do ajuste/.test(prop.tx));
const falta = M.fatosDe({ agora: dom, faltas:[{ mod:'run', k:'B', nome:'Corrida leve', dia: dom - 3 * D }] })[0];
t('treino não registrado: fato curto + caminho para a recomendação', falta.d === 'paravoce' && falta.m.card === 'faltas:run' && !/siga o plano/.test(falta.tx), falta);
const cq = M.fatosDe({ agora: dom, conquistas:[{ k:'t_natal', nome:'Natal em Movimento' }, { k:'mes:2026-11', nome:'Desafio', mes:true }] });
t('conquista: abre a própria conquista (guarda a chave)', cq[0].d === 'conquistas' && cq[0].m.k === 't_natal');
t('desafio do mês tem título próprio', cq[1].ti === 'Desafio do mês');
// mesmo fato não entra duas vezes
const r1 = M.mesclar(null, [f1], dom), r2 = M.mesclar(r1.reg, [f1], dom + 60000);
t('mesmo aviso não duplica', r2.reg.itens.length === 1 && r2.novos.length === 0);

console.log(`RC 36.6: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
