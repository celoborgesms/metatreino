// RC 35.4 — lógica pura (Node, sem DOM)
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../fonte/app-plus/999999-rc354-auditoria-ajustes.js', 'utf8');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(src + '\n;this.MT354 = MT354;', ctx);
const M = ctx.MT354;
let ok = 0, falhas = 0;
const conf = (n, c) => { if (c) { ok++; } else { falhas++; console.log('FALHA', n); } };

// prontidão: rotina não notifica nem badge; relevante muda notifica; mesma não; dispensado não
let d = M.prontidaoDecisao({ nivel: 'boa', titulo: 'Boa para treinar', motivos: [] });
conf('rotina sem badge/sistema', !d.badge && !d.notificarSistema && d.guardarNoSino);
d = M.prontidaoDecisao({ nivel: 'leve', titulo: 'Pegue leve', motivos: ['dor'] });
conf('relevante notifica', d.badge && d.notificarSistema);
const chave = d.chave;
d = M.prontidaoDecisao({ nivel: 'leve', titulo: 'Pegue leve', motivos: ['dor'], anterior: chave });
conf('mesma prontidão não repete sistema', !d.notificarSistema && d.motivo === 'mesma-prontidao');
d = M.prontidaoDecisao({ nivel: 'leve', titulo: 'Pegue leve', motivos: ['dor'], dispensado: true });
conf('dispensado respeitado', !d.badge && !d.notificarSistema && !d.guardarNoSino);
d = M.prontidaoDecisao({ nivel: 'boa', titulo: 'Boa', motivos: [], lembrete: true });
conf('lembrete opt-in notifica rotina', d.notificarSistema);

// semana musculação
conf('sem planejado sem invenção', M.semanaMusculacao({}).decisao === 'sem-dados');
conf('cumprida avança apontando', M.semanaMusculacao({ planejados: 4, feitos: 4, rpeMedio: 7 }).decisao === 'avancar-apontando');
conf('RPE alto recua', M.semanaMusculacao({ planejados: 4, feitos: 4, rpeMedio: 9 }).decisao === 'recuar');
conf('2 exaustos recua', M.semanaMusculacao({ planejados: 4, feitos: 4, exaustos: 2 }).decisao === 'recuar');
conf('baixa 1a sem compensar', M.semanaMusculacao({ planejados: 4, feitos: 1 }).decisao === 'manter-sem-compensar');
conf('baixa 2a recua', M.semanaMusculacao({ planejados: 4, feitos: 1, semanasBaixas: 1 }).decisao === 'recuar');
conf('dor prioridade', M.semanaMusculacao({ planejados: 4, feitos: 4, dorRepetida: true }).decisao === 'cuidar-dor');
conf('deload não avança', M.semanaMusculacao({ planejados: 4, feitos: 4, deload: true }).decisao === 'manter-deload');
const sem = M.semanaMusculacao({ planejados: 3, feitos: 3, extras: 2 });
conf('extras não inflam', sem.cumprimento === 1 && /à parte/.test(sem.extrasTexto));

// porquê/RIR
conf('deload RIR longe', /4 repetições/.test(M.porqueDia({ fase: 'Deload' })));
conf('sobrecarga RIR perto', /1–2/.test(M.porqueDia({ fase: 'Sobrecarga', nomeDia: 'Treino B', principais: ['Agachamento'] })));

// descanso honesto
let t = M.descansoTexto({ restanteSeg: 75, horaTermino: '16:52:10', nome: 'Supino' });
conf('título horário exato', t.titulo === 'Descanso até 16:52');
conf('corpo cerca de + término', /cerca de 1 min/.test(t.corpo) && /16:52:10/.test(t.corpo));
t = M.descansoTexto({ restanteSeg: 30, horaTermino: '16:52:10', pausado: true });
conf('pausado honesto', /pausado/i.test(t.titulo) && /menos de 1 min/.test(t.corpo));

// temas/planos
const r = M.temasResumo({ a: {}, b: {}, natal: { sazonal: true } }, ['a', 'natal']);
conf('temas contagem', r.permanentes === 2 && r.sazonais === 1 && r.gratisPermanentes === 1 && r.premiumPermanentes === 1);
const linhas = M.planosLinhas();
conf('planos sem assistente', !JSON.stringify(linhas).includes('Assistente'));
conf('planos temas 4/9', linhas.some(l => l[0] === 'Temas' && l[1] === '4 + temporada' && l[2] === '9 + temporada'));
conf('prontidão nos dois planos', linhas.some(l => /Prontidão/.test(l[0]) && l[1] === true && l[2] === true));

console.log(`rc354 lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
