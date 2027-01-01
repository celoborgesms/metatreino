// RC 35.7 (E) — conquistas, constância mensal, metas/eventos, anti-farm.
const fs = require('fs');
const path = require('path');
const E = require('../fonte/app-plus/999999-rc357-e-conquistas.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const DIA = 86400000;
const base = new Date(2026, 11, 16, 18, 0).getTime(); // qua 16/12/2026
const dia = (d, h) => new Date(2026, 11, d, h == null ? 18 : h, 0).getTime();
const lift = (at, dur, series) => ({ _t:'musculacao', at, duration: dur == null ? 45 : dur, name:'Treino A',
  exercisesDone:[{ id:'supino', sets:Array.from({ length: series == null ? 4 : series }, () => ({ peso:40, reps:10 })) }] });
const run = (at, km, dur) => ({ _t:'corrida', at, distance: km, duration: dur == null ? km * 6 : dur });

// ---------- anti-farm: vazio, duplicado, impossível ----------
t('treino vazio nao valida', !E.sessaoValida({ _t:'musculacao', at:base, duration:0, exercisesDone:[] }, base));
t('corrida vazia nao valida', !E.sessaoValida(run(base, 0, 0), base));
t('ritmo impossivel nao valida', !E.sessaoValida(run(base, 10, 10), base));
t('futuro nao valida', !E.sessaoValida(lift(base + 3 * DIA), base));
t('treino curto real valida', E.sessaoValida(lift(base, 12, 3), base));
t('corrida real valida', E.sessaoValida(run(base, 5, 30), base));
const dup = E.sessoesValidas([lift(base), lift(base + 5 * 60000), lift(base + 10 * 60000)], base + DIA);
t('duplicado em 30min conta 1', dup.length === 1);
const dois = E.sessoesValidas([lift(dia(15, 7)), lift(dia(15, 19))], base);
t('manha e noite contam 2', dois.length === 2);
const farm = E.sessoesValidas(Array.from({ length: 10 }, (_, i) =>
  lift(dia(15, 6 + i), 45, 4 + (i % 2))), base);
t('teto 2 por modalidade/dia', farm.length === 2);
const cFarm = E.contagens([lift(dia(14)), lift(dia(14) + 10 * 60000), { _t:'musculacao', at:dia(15), duration:0, exercisesDone:[] },
  run(dia(14, 7), 5), run(dia(14, 7) + 10 * 60000, 5)], base);
t('contagem ignora vazio e duplicado', cFarm.lift === 1 && cFarm.run === 1 && cFarm.dias === 1);
t('dia duplo detectado', cFarm.diasDuplos === 1);

// ---------- progresso real e próximas alcançáveis ----------
const ctx = { c: E.contagens([lift(dia(1)), lift(dia(3)), lift(dia(5)), lift(dia(8)), lift(dia(10)),
  lift(dia(12)), lift(dia(14)), lift(dia(15)), run(dia(2), 4), run(dia(9), 4.5)], base),
  ajustado:{ lift:8, run:2, total:10, kmRun:8.5 }, pr:1, caliDias:0, hibSemanas:1, duplaDias:0 };
t('progresso lift_10', E.progressoConquista('lift_10', ctx).atual === 8);
t('progresso 5k pelo melhor', E.progressoConquista('run_5k_run', ctx).atual === 4.5);
t('progresso primeiro PR', E.progressoConquista('first_pr', ctx).atual === 1);
t('progresso sequencia historica', E.progressoConquista('streak_7',
  { c:{ melhorSeq:9 } }).atual === 9);
const catalogo = [
  { id:'lift_10', name:'10 treinos', cat:'lift' }, { id:'lift_50', name:'50 treinos', cat:'lift' },
  { id:'run_5k_run', name:'5K', cat:'run' }, { id:'run_42k_run', name:'Maratona', cat:'run' },
  { id:'bike_50k', name:'Pedal 50K', cat:'bike' }, { id:'monday', name:'Segunda', cat:'geral', secret:true },
  { id:'century', name:'Clube dos 100', cat:'geral' }, { id:'dupla_5', name:'Dupla', cat:'dupla' }
];
const progs = {};
catalogo.forEach(x => { const p = E.progressoConquista(x.id, ctx); if(p) progs[x.id] = p; });
const prox = E.proximas(catalogo, [], progs, t2 => t2.cat !== 'bike', 3);
t('proximas no maximo 3', prox.length <= 3 && prox.length >= 2);
t('proxima mais perto primeiro', prox[0].id === 'run_5k_run');
t('secreta bloqueada fora', !prox.some(x => x.id === 'monday'));
t('modalidade irrelevante fora', !prox.some(x => x.id === 'bike_50k'));
t('longe demais fora (maratona/century)', !prox.some(x => x.id === 'run_42k_run' || x.id === 'century'));
t('uma por familia', new Set(prox.map(x => x.familia)).size === prox.length);
t('falta calculada', Math.abs(prox[0].falta - 0.5) < 0.001);
const proxGanha = E.proximas(catalogo, ['run_5k_run'], progs, () => true, 3);
t('ganha sai das proximas', !proxGanha.some(x => x.id === 'run_5k_run'));
t('filtro musculacao', E.filtroDe({ cat:'lift' }) === 'musculacao' && E.filtroDe({ cat:'cali' }) === 'musculacao');
t('filtro corrida', E.filtroDe({ cat:'run' }) === 'corrida' && E.filtroDe({ cat:'hibrido' }) === 'corrida');
t('filtro constancia', E.filtroDe({ cat:'streak' }) === 'constancia' && E.filtroDe({ cat:'geral' }) === 'constancia');
t('filtro comunidade', E.filtroDe({ cat:'dupla' }) === 'comunidade');
t('filtro secretas', E.filtroDe({ cat:'geral', secret:true }) === 'secretas');

// ---------- constância relativa ao plano ----------
t('tiers 12 planejados', JSON.stringify(E.tiersConstancia(12)) === JSON.stringify({ bronze:7, prata:10, ouro:11 }));
t('tiers 8 planejados', JSON.stringify(E.tiersConstancia(8)) === JSON.stringify({ bronze:5, prata:6, ouro:7 }));
t('tiers 4 planejados', JSON.stringify(E.tiersConstancia(4)) === JSON.stringify({ bronze:2, prata:3, ouro:4 }));
t('plano curto sem medalha', E.tiersConstancia(3) === null);
const planejados = [1,3,5,8,10,12,15,17,19,22,24,26].map(d => dia(d, 0));
const const1 = E.constancia({ planejados, ativos:[1,3,5,8,10,12,15].map(d => dia(d)),
  mesIni:dia(1, 0), mesFim:new Date(2027, 0, 1).getTime(), hoje:dia(16, 0) });
t('constancia bronze com 7/12', const1.nivel === 'bronze' && const1.feitos === 7);
t('constancia proximo prata falta 3', const1.proximo.nivel === 'prata' && const1.proximo.falta === 3 && const1.proximo.possivel);
const constFerias = E.constancia({ planejados, ferias:[22,24,26].map(d => dia(d, 0)),
  ativos:[1,3,5,8,10,12,15,17].map(d => dia(d)),
  mesIni:dia(1, 0), mesFim:new Date(2027, 0, 1).getTime(), hoje:dia(31, 0) });
t('ferias saem do denominador', constFerias.planejados === 9 && constFerias.feriasFora === 3);
t('ferias nao punem (prata/ouro alcancavel)', constFerias.nivel === 'prata' || constFerias.nivel === 'ouro');
const constExagero = E.constancia({ planejados, ativos:Array.from({ length: 28 }, (_, i) => dia(i + 1)),
  mesIni:dia(1, 0), mesFim:new Date(2027, 0, 1).getTime(), hoje:dia(31, 0) });
t('exagero nao passa de 100%', constExagero.pct === 100 && constExagero.nivel === 'ouro');
const constPulo = E.constancia({ planejados, pulados:planejados.slice(),
  ativos:[dia(1), dia(3)], mesIni:dia(1, 0), mesFim:new Date(2027, 0, 1).getTime(), hoje:dia(31, 0) });
t('pulo sai so ate 1/3', constPulo.pulosFora === 4 && constPulo.planejados === 8);
const constImpossivel = E.constancia({ planejados, ativos:[dia(1)],
  mesIni:dia(1, 0), mesFim:new Date(2027, 0, 1).getTime(), hoje:dia(26, 0) });
t('bronze impossivel sinalizado sem culpa', constImpossivel.proximo && !constImpossivel.proximo.possivel);
// mescla: só sobe, nunca apaga nem desce, data não anda para depois
let m = E.mesclaConstancia({}, '2026-12', { nivel:'bronze', feitos:7, planejados:12 }, 1000);
t('mescla grava bronze', m.mudou && m.mapa['2026-12'].nivel === 'bronze' && m.mapa['2026-12'].em === 1000);
m = E.mesclaConstancia(m.mapa, '2026-12', { nivel:'ouro', feitos:11, planejados:12 }, 2000);
t('mescla sobe para ouro', m.mudou && m.mapa['2026-12'].nivel === 'ouro');
const m2 = E.mesclaConstancia(m.mapa, '2026-12', { nivel:'bronze', feitos:2, planejados:12 }, 3000);
t('mescla nunca desce', !m2.mudou && m2.mapa['2026-12'].nivel === 'ouro' && m2.mapa['2026-12'].feitos === 11);
const m3 = E.mesclaConstancia(m.mapa, '2027-01', null, 4000);
t('mescla sem nivel preserva historico', !m3.mudou && !!m3.mapa['2026-12']);

// ---------- rotação das metas do mês ----------
for(let mes = 1; mes <= 12; mes++){
  const atual = E.rotacaoMes(mes, true, true);
  const seguinte = E.rotacaoMes(mes === 12 ? 1 : mes + 1, true, true);
  t('rotacao mes ' + mes + ' tem 4 bases', atual.length === 4);
  t('rotacao mes ' + mes + ' nao repete no vizinho', !atual.some(b => seguinte.includes(b)));
}
t('rotacao sem corrida substitui', E.rotacaoMes(2, true, false).every(b => E.CAT_BASE[b] !== 'run'));
t('rotacao sem musculacao substitui', E.rotacaoMes(2, false, true).every(b => E.CAT_BASE[b] !== 'lift'));
t('rotacao sem plano so geral', E.rotacaoMes(6, false, false).every(b => E.CAT_BASE[b] === 'geral'));

// ---------- tetos das metas pelo plano ----------
const ctxPlano = { escala:1.3, fator:1, planejadosMes:13, liftMes:13, runMes:9, kmPlanoMes:60 };
t('lift ouro nao passa do plano', E.tiersMeta('lift', [6, 10, 14], ctxPlano)[2] <= 13);
t('dias ouro teto plano+2', E.tiersMeta('dias', [8, 12, 18], ctxPlano)[2] <= 15);
t('sequencia maximo 4 (descanso)', E.tiersMeta('seq', [3, 5, 7], ctxPlano)[2] === 4);
t('cedo maximo 3', E.tiersMeta('early', [2, 4, 6], ctxPlano)[2] === 3);
t('prs maximo 3', E.tiersMeta('prs', [1, 3, 5], ctxPlano)[2] === 3);
t('km ouro teto pelo plano de corrida', E.tiersMeta('km', [15, 30, 50], ctxPlano)[2] <= 69);
t('fator 1o mes proporcional', E.tiersMeta('dias', [8, 12, 18], { escala:1, fator:0.5, planejadosMes:13 })[0] === 4);
t('fator nao mexe em recorde', E.tiersMeta('prs', [1, 3, 5], { escala:1, fator:0.5 })[0] === 1);
['dias','lift','cardio','mix','series','minutos','km','pernas'].forEach(b => {
  const a = E.tiersMeta(b, [6, 10, 14], ctxPlano);
  t('tiers monotonicos ' + b, a[0] <= a[1] && a[1] <= a[2] && a[0] >= 1);
});
const ctx2x = { escala:0.75, fator:1, planejadosMes:9, liftMes:9, runMes:0, kmPlanoMes:0 };
t('plano 2x: dias prata cabe', E.tiersMeta('dias', [8, 12, 18], ctx2x)[1] <= 9);

// ---------- meta de evento ----------
t('evento teto pelo planejado', E.metaEventoCap(20, { diasPeriodo:31, planejadosPeriodo:13, feriasPlanejados:0 }) === 14);
t('evento ferias reduzem teto', E.metaEventoCap(20, { diasPeriodo:31, planejadosPeriodo:13, feriasPlanejados:3 }) === 11);
t('evento curto teto pelo periodo', E.metaEventoCap(9, { diasPeriodo:10, planejadosPeriodo:0 }) === 9);
t('evento meta gentil mantida', E.metaEventoCap(6, { diasPeriodo:31, planejadosPeriodo:13 }) === 6);

// ---------- reconstrução só acrescenta ----------
const antes = { trophies:['lift_10', 'century'], trophyDates:{ lift_10:111, century:222 },
  conqRevogadas:{ first_pr:333 } };
const rec = E.mesclaConquistas(antes, [
  { id:'streak_7', data:50 }, { id:'lift_10', data:999 }, { id:'first_pr', data:60 }, { id:'century', data:100 }
]);
t('reconstrucao acrescenta', rec.trophies.includes('streak_7') && rec.novas.length === 1);
t('reconstrucao nao apaga', rec.trophies.includes('lift_10') && rec.trophies.includes('century'));
t('reconstrucao data antiga vence', rec.trophyDates.lift_10 === 111 && rec.trophyDates.century === 100);
t('revogada nao volta', !rec.trophies.includes('first_pr'));

// ---------- regressões de fonte: nada inflado, nada fora do escopo ----------
const fonte = fs.readFileSync(path.join(__dirname, '..', 'fonte/app-plus/999999-rc357-e-conquistas.js'), 'utf8');
t('sem conquista nova no catalogo', !/TROPHIES\.push/.test(fonte));
t('sem XP novo (constancia sem XP)', /Sem XP extra/.test(fonte) && !/rc357Constancia[\s\S]{0,200}medals\.push/.test(fonte));
t('XP existentes apenas exibidos', /bronze: 40, prata: 60, ouro: 90/.test(fonte) && /XP_EVENTO = 120/.test(fonte));
t('css idempotente', /mt357e-css/.test(fonte) && /getElementById\('mt357e-css'\)/.test(fonte));
t('nao apaga conquista/medalha', !/state\.trophies\s*=\s*\[\]|state\.medals\s*=\s*\[\]|delete state\.trophyDates/.test(fonte));
t('participacao aberta mantem meta', /meta congelada/.test(fonte));

console.log(`rc357-e-conquistas: ${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
